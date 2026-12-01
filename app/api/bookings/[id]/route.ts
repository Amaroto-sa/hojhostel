import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  DEFAULT_HOUSE_RULES,
  sendEmail,
  bookingStatusEmail,
  sendTelegramNotification,
} from "@/lib/email";
import { calculateDueDate } from "@/lib/due-date";
import { sendBroadcastTemplateMessage, stripHtmlToPlainText } from "@/lib/whatsapp-cloud";

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || (session.user.role !== "ADMIN" && session.user.role !== "SUPER_ADMIN")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    const body = await request.json();
    const { status, checkInDate: newCheckInDate, adminNotes, idStatus, roomId } = body;

    const booking = await prisma.booking.findUnique({
      where: { id: params.id },
      include: {
        user: { select: { email: true, name: true } },
        listing: { include: { house: true } },
      },
    });

    if (!booking) {
      return NextResponse.json({ error: "Booking not found" }, { status: 404 });
    }

    const effectiveRoomId = roomId !== undefined ? (roomId || null) : booking.roomId;

    const updateData: any = {};
    if (status) updateData.status = status;
    if (idStatus) updateData.idStatus = idStatus;
    if (roomId !== undefined) updateData.roomId = effectiveRoomId;
    if (newCheckInDate) updateData.checkInDate = new Date(newCheckInDate);
    if (adminNotes) {
      updateData.notes = booking.notes ? `${booking.notes}\nAdmin Note: ${adminNotes}` : `Admin Note: ${adminNotes}`;
    }

    const updated = await prisma.booking.update({
      where: { id: params.id },
      data: updateData,
    });

    const clientEmail = booking.residentEmail || booking.user?.email || null;

    if (status === "APPROVED") {
      const effectiveCheckInDate = newCheckInDate ? new Date(newCheckInDate) : new Date(booking.checkInDate);
      const receiptNumber =
        "REC-" +
        Date.now().toString(36).toUpperCase() +
        Math.random().toString(36).substring(2, 6).toUpperCase();

      // Check if this is a RENEWAL of an existing active/overdue stay in the same listing
      let renewedExisting = false;
      let finalDueDate = calculateDueDate(effectiveCheckInDate, booking.duration, booking.durationCount);

      if (booking.bookingType === "RENEWAL" && booking.existingResidentId) {
        const existingRes = await prisma.resident.findUnique({
          where: { id: booking.existingResidentId },
        });

        if (
          existingRes &&
          existingRes.listingId === booking.listingId &&
          (existingRes.status === "ACTIVE" || existingRes.status === "OVERDUE")
        ) {
          const baseDate =
            new Date(existingRes.dueDate) > new Date() ? new Date(existingRes.dueDate) : effectiveCheckInDate;
          finalDueDate = calculateDueDate(baseDate, booking.duration, booking.durationCount);

          const newDurationCount =
            booking.duration === existingRes.duration
              ? existingRes.durationCount + booking.durationCount
              : booking.durationCount;

          await prisma.resident.update({
            where: { id: existingRes.id },
            data: {
              duration: booking.duration,
              durationCount: newDurationCount,
              dueDate: finalDueDate,
              status: "ACTIVE",
              roomId: effectiveRoomId || existingRes.roomId,
              renewals: {
                create: {
                  previousDueDate: existingRes.dueDate,
                  newDueDate: finalDueDate,
                  duration: booking.duration,
                  durationCount: booking.durationCount,
                  amountPaid: booking.totalPrice || 0,
                  discountApplied: booking.discountApplied || 0,
                  notes:
                    booking.discountApplied > 0
                      ? `Self-service QR renewal (3% Loyalty Discount: -₦${booking.discountApplied.toLocaleString()})`
                      : "Self-service renewal approved",
                },
              },
              receipts: {
                create: {
                  receiptNumber,
                  amount: booking.totalPrice || 0,
                  description: `Stay renewal for ${booking.durationCount} ${booking.duration.toLowerCase()}${
                    booking.discountApplied > 0
                      ? ` (3% Loyalty Discount Applied: -₦${booking.discountApplied.toLocaleString()})`
                      : ""
                  }`,
                  type: "RENEWAL",
                  userId: booking.userId || null,
                  bookingId: booking.id,
                },
              },
            },
          });

          renewedExisting = true;
        }
      }

      if (!renewedExisting) {
        let profile = null;
        if (booking.userId) {
          profile = await prisma.customerProfile.findUnique({
            where: { userId: booking.userId },
          });
          if (!profile) {
            profile = await prisma.customerProfile.create({
              data: { userId: booking.userId, phone: booking.residentPhone },
            });
          }
        }

        await prisma.resident.create({
          data: {
            customerProfileId: profile?.id,
            bookingId: booking.id,
            listingId: booking.listingId,
            roomId: effectiveRoomId,
            name: booking.residentName,
            phone: booking.residentPhone,
            email: booking.residentEmail || booking.user?.email || null,
            address: booking.residentAddress,
            emergencyContact: booking.emergencyContact || "On file",
            emergencyRel: booking.emergencyRel || "On file",
            checkInDate: effectiveCheckInDate,
            duration: booking.duration,
            durationCount: booking.durationCount,
            dueDate: finalDueDate,
            status: "ACTIVE",
            receipts: {
              create: {
                receiptNumber,
                amount: booking.totalPrice || 0,
                description: `Booking payment for ${booking.durationCount} ${booking.duration.toLowerCase()}${
                  booking.discountApplied > 0
                    ? ` (3% Loyalty Discount Applied: -₦${booking.discountApplied.toLocaleString()})`
                    : ""
                }`,
                type: "BOOKING",
                userId: booking.userId || null,
                bookingId: booking.id,
              },
            },
          },
        });

        await prisma.listing.update({
          where: { id: booking.listingId },
          data: {
            occupied: { increment: 1 },
            status:
              booking.listing.occupied + 1 >= booking.listing.capacity
                ? "OCCUPIED"
                : booking.listing.occupied + 1 > 0
                ? "LIMITED"
                : "AVAILABLE",
          },
        });

        if (effectiveRoomId) {
          await prisma.room.update({
            where: { id: effectiveRoomId },
            data: { status: "OCCUPIED" },
          });
        }
      }

      const [rulesSetting, approvalSetting] = await Promise.all([
        prisma.setting.findUnique({ where: { key: "house_rules" } }),
        prisma.setting.findUnique({ where: { key: "email_booking_approved" } }),
      ]);

      const houseRulesText = rulesSetting?.value?.trim() || DEFAULT_HOUSE_RULES;
      const customApprovalText = approvalSetting?.value?.trim() || "";

      if (clientEmail) {
        const htmlContent = `
          <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;padding:24px;background:#0a0a0c;color:#f5f5f7;border-radius:16px;">
            <h1 style="color:#4ade80;">${renewedExisting ? "Stay Renewal Confirmed ✅" : "Bed Space Booking Confirmed ✅"}</h1>
            <p style="font-size:16px;">Hi ${booking.residentName},</p>
            <p style="font-size:16px;">${
              renewedExisting
                ? `Your stay extension at <strong style="color:#ff7a1a;">${booking.listing.house?.name || "HOJ Hostel"}</strong> (${booking.listing.title}) has been approved! Your new due date is <strong>${finalDueDate.toDateString()}</strong>.`
                : `Congratulations! Your reservation at <strong style="color:#ff7a1a;">${booking.listing.house?.name || "HOJ Hostel"}</strong> (${booking.listing.title}) has been officially approved.`
            }</p>
            ${
              booking.discountApplied > 0
                ? `<p style="color:#4ade80;font-size:14px;">🎉 3% Loyalty Discount Applied: -₦${booking.discountApplied.toLocaleString()}</p>`
                : ""
            }
            <div style="background:rgba(255,255,255,0.05);padding:20px;border-radius:12px;margin:24px 0;border-left:4px solid #ff7a1a;">
              <h2 style="font-size:16px;margin-top:0;color:#ff7a1a;">Banking &amp; Payment Instructions</h2>
              <p style="margin:8px 0 0;font-size:15px;line-height:1.6;">${
                customApprovalText
                  ? customApprovalText.replace(/\n/g, "<br />")
                  : "Make your payment directly to the hostel management and share your receipt."
              }</p>
            </div>

            <div style="background:rgba(255,255,255,0.05);padding:20px;border-radius:12px;margin:24px 0;">
              <h2 style="font-size:16px;margin-top:0;color:#fff;">Hostel House Rules &amp; Welcome Guide</h2>
              <div style="font-size:14px;line-height:1.7;color:#ccc;">
                 ${houseRulesText.replace(/\n/g, "<br />")}
              </div>
            </div>

            <p>For any questions or to submit payment proof, please message us on WhatsApp:</p>
            <div style="margin:16px 0;">
              <a href="{{WHATSAPP_LINK}}" style="background:#ff7a1a;color:#111;font-weight:bold;padding:12px 24px;border-radius:30px;text-decoration:none;display:inline-block;font-size:14px;">Contact HOJ Hostel</a>
            </div>
            <hr style="border:none;border-top:1px solid rgba(255,255,255,0.1);margin:24px 0;" />
            <p style="color:#666;font-size:12px;">House of Jesse (HOJ Hostel) Administration</p>
          </div>
        `;

        await sendEmail({
          to: clientEmail,
          subject: renewedExisting
            ? "Stay Renewal Approved — HOJ Hostel ✅"
            : "Booking Approved — House Rules & Payment Details Inside ✅",
          html: htmlContent,
          type: "booking_approved_combined",
        });
      }

      // Non-blocking WhatsApp notification via approved Meta template (with structured payment instructions)
      if (booking.residentPhone) {
        try {
          const bookingRef = booking.id.substring(booking.id.length - 8).toUpperCase();
          const assignedRoom = effectiveRoomId
            ? await prisma.room.findUnique({
                where: { id: effectiveRoomId },
                select: { roomNumber: true },
              })
            : null;
          const spaceLabel = `${booking.listing.title}${
            assignedRoom?.roomNumber ? ` (${assignedRoom.roomNumber})` : ""
          } at ${booking.listing.house?.name || "HOJ Hostel"}`;

          const paymentInstructionsText = customApprovalText
            ? stripHtmlToPlainText(customApprovalText)
            : "Please pay directly to HOJ Hostel management and send your payment receipt here on WhatsApp.";

          const amountPart =
            booking.totalPrice !== null && booking.totalPrice !== undefined
              ? ` | Amount Due: ₦${booking.totalPrice.toLocaleString()}${
                  booking.discountApplied > 0
                    ? ` (3% VIP -₦${booking.discountApplied.toLocaleString()})`
                    : ""
                }`
              : "";

          const waMsg = [
            renewedExisting
              ? `Your stay renewal for ${spaceLabel} is APPROVED.`
              : `Your booking for ${spaceLabel} is APPROVED.`,
            `Ref: #${bookingRef}${amountPart} | Due Date: ${finalDueDate.toDateString()}.`,
            `Payment Instructions: ${paymentInstructionsText}`,
            `Full house rules & welcome guide have also been sent to your email.`,
          ].join(" ");

          await sendBroadcastTemplateMessage(booking.residentPhone, booking.residentName, waMsg);
        } catch (waErr: any) {
          console.warn("[Booking Approval WhatsApp] Skipped/Failed:", waErr.message);
        }
      }

      await sendTelegramNotification(
        `✅ <b>${renewedExisting ? "Renewal Approved" : "Booking Approved"}</b>\n<b>Resident:</b> ${
          booking.residentName
        }\n<b>Accommodation:</b> ${booking.listing.title}\n<b>Due Date:</b> ${finalDueDate.toDateString()}`
      );
    } else if (status === "REJECTED" || status === "CANCELLED") {
      if (booking.status === "APPROVED" && status === "CANCELLED") {
        await prisma.listing.update({
          where: { id: booking.listingId },
          data: { occupied: { decrement: 1 } },
        });
        await prisma.resident.updateMany({
          where: { bookingId: booking.id },
          data: { status: "INACTIVE" },
        });
        if (booking.roomId) {
          await prisma.room.update({
            where: { id: booking.roomId },
            data: { status: "VACANT" },
          });
        }
      }

      if (clientEmail) {
        const s = await prisma.setting.findUnique({ where: { key: "email_booking_rejected" } });
        const customText = s?.value || "";
        const statusEmailData = bookingStatusEmail(booking.residentName, status, customText);
        await sendEmail({ to: clientEmail, ...statusEmailData, type: "booking_status" });
      }
      if (status === "REJECTED") {
        await sendTelegramNotification(
          `❌ <b>Booking Rejected</b>\n<b>Resident:</b> ${booking.residentName}\n<b>Accommodation:</b> ${booking.listing.title}`
        );
      }
    } else if (status && clientEmail) {
      const statusEmailData = bookingStatusEmail(booking.residentName, status);
      await sendEmail({ to: clientEmail, ...statusEmailData, type: "booking_status" });
    }

    return NextResponse.json(updated);
  } catch (error) {
    console.error("[Booking Update] Error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
