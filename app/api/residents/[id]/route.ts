import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { calculateDueDate } from "@/lib/due-date";
import { sendEmail, sendTelegramNotification } from "@/lib/email";
import { applyLoyaltyDiscount, calculateStayPrice, getResidentLoyaltyStats } from "@/lib/loyalty";
import { sendBroadcastTemplateMessage, stripHtmlToPlainText } from "@/lib/whatsapp-cloud";

async function syncRoomOccupancy(roomId: string | null) {
  if (!roomId) return;
  const room = await prisma.room.findUnique({ where: { id: roomId } });
  if (!room || room.status === "MAINTENANCE") return;

  const activeInRoom = await prisma.resident.count({
    where: {
      roomId,
      status: { in: ["ACTIVE", "OVERDUE"] },
    },
  });

  await prisma.room.update({
    where: { id: roomId },
    data: { status: activeInRoom > 0 ? "OCCUPIED" : "VACANT" },
  });
}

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
    const { status: newStatus, roomId: newRoomId, action, ...rest } = body;

    const resident = await prisma.resident.findUnique({
      where: { id: params.id },
      include: {
        listing: { include: { house: true } },
        room: true,
        customerProfile: true,
      },
    });

    if (!resident) {
      return NextResponse.json({ error: "Resident not found" }, { status: 404 });
    }

    // Move out / deactivate handling
    if (newStatus === "MOVED_OUT" || newStatus === "INACTIVE") {
      if (resident.listingId) {
        const activeCount = await prisma.resident.count({
          where: {
            listingId: resident.listingId,
            status: { in: ["ACTIVE", "OVERDUE"] },
            id: { not: resident.id },
          },
        });

        const listing = await prisma.listing.findUnique({ where: { id: resident.listingId } });
        if (listing) {
          await prisma.listing.update({
            where: { id: resident.listingId },
            data: {
              occupied: activeCount,
              status: activeCount === 0 ? "AVAILABLE" : activeCount < listing.capacity ? "LIMITED" : "OCCUPIED",
            },
          });
        }
      }

      const updated = await prisma.resident.update({
        where: { id: params.id },
        data: { status: newStatus },
      });

      await syncRoomOccupancy(resident.roomId);
      return NextResponse.json(updated);
    }

    // Room reassignment
    if (newRoomId !== undefined && action !== "RENEW") {
      const oldRoomId = resident.roomId;
      const targetRoomId = newRoomId || null;

      const updated = await prisma.resident.update({
        where: { id: params.id },
        data: { roomId: targetRoomId },
      });

      await syncRoomOccupancy(oldRoomId);
      await syncRoomOccupancy(targetRoomId);

      return NextResponse.json(updated);
    }

    // Stay renewal + 3% Loyalty Discount on 5+ extensions
    if (action === "RENEW") {
      const extensionCount = body.extensionCount ? Math.max(1, Number(body.extensionCount)) : 1;
      const extensionDuration = (body.extensionDuration || resident.duration) as "DAILY" | "WEEKLY" | "MONTHLY";

      const currentDueDate = new Date(resident.dueDate);
      const newDueDate = calculateDueDate(currentDueDate, extensionDuration, extensionCount);

      const newDurationCount =
        extensionDuration === resident.duration
          ? resident.durationCount + extensionCount
          : extensionCount;

      const rawAmount = resident.listing
        ? calculateStayPrice(resident.listing.price, extensionDuration, extensionCount)
        : 0;

      const loyalty = await getResidentLoyaltyStats({
        residentId: resident.id,
        phone: resident.phone,
        email: resident.email,
      });

      const pricing = applyLoyaltyDiscount(rawAmount, loyalty.renewalCount);
      const receiptNumber =
        "REC-" +
        Date.now().toString(36).toUpperCase() +
        Math.random().toString(36).substring(2, 6).toUpperCase();

      const renewed = await prisma.resident.update({
        where: { id: params.id },
        data: {
          durationCount: newDurationCount,
          duration: extensionDuration,
          dueDate: newDueDate,
          status: "ACTIVE",
          renewals: {
            create: {
              previousDueDate: currentDueDate,
              newDueDate,
              duration: extensionDuration,
              durationCount: extensionCount,
              amountPaid: pricing.finalAmount,
              discountApplied: pricing.discountApplied,
              notes: pricing.loyaltyEligible
                ? `Admin renewal with 3% Loyalty Discount (-₦${pricing.discountApplied.toLocaleString()})`
                : "Manual renewal via admin",
            },
          },
          receipts: {
            create: {
              receiptNumber,
              amount: pricing.finalAmount,
              description: `Renewal for ${extensionCount} ${extensionDuration.toLowerCase()}${
                pricing.loyaltyEligible
                  ? ` (3% Loyalty Discount Applied: -₦${pricing.discountApplied.toLocaleString()})`
                  : ""
              }`,
              type: "RENEWAL",
              userId: resident.customerProfile?.userId || null,
              bookingId: resident.bookingId || null,
            },
          },
        },
      });

      const durationLabel =
        extensionDuration === "DAILY" ? "day" : extensionDuration === "WEEKLY" ? "week" : "month";

      if (resident.email) {
        const renewalEmail = {
          subject: "Stay Extended — HOJ Hostel",
          html: `
            <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;padding:24px;background:#0a0a0c;color:#f5f5f7;border-radius:16px;border:1px solid rgba(255,122,26,0.1);">
              <h1 style="color:#ff7a1a;font-size:24px;margin-bottom:20px;">Stay Extended ✅</h1>
              <p style="font-size:16px;line-height:1.6;">Hi ${resident.name},</p>
              <p style="font-size:16px;line-height:1.6;">Your stay at <strong>House of Jesse Hostel</strong> has been extended.</p>
              <div style="background:rgba(255,255,255,0.05);padding:20px;border-radius:12px;margin:24px 0;">
                <table style="width:100%;font-size:14px;line-height:2.2;">
                  <tr><td style="color:#b1b1ba;width:140px;">Accommodation:</td><td style="color:#ececf0;"><strong>${resident.listing?.title || "N/A"}</strong></td></tr>
                  <tr><td style="color:#b1b1ba;">Location:</td><td style="color:#ececf0;">${resident.listing?.house?.name || "HOJ"}</td></tr>
                  <tr><td style="color:#b1b1ba;">Extension:</td><td style="color:#ececf0;"><strong>${extensionCount} ${durationLabel}${extensionCount > 1 ? "s" : ""}</strong></td></tr>
                  ${
                    pricing.loyaltyEligible
                      ? `<tr><td style="color:#4ade80;">Loyalty Discount (3%):</td><td style="color:#4ade80;">-₦${pricing.discountApplied.toLocaleString()}</td></tr>`
                      : ""
                  }
                  <tr><td style="color:#b1b1ba;">Amount:</td><td style="color:#ececf0;"><strong>₦${pricing.finalAmount.toLocaleString()}</strong></td></tr>
                  <tr><td style="color:#b1b1ba;">New Due Date:</td><td style="color:#ff7a1a;font-weight:bold;font-size:16px;">${newDueDate.toDateString()}</td></tr>
                </table>
              </div>
              <div style="margin:16px 0;">
                <a href="{{WHATSAPP_LINK}}" style="background:#ff7a1a;color:#111;font-weight:bold;padding:12px 24px;border-radius:30px;text-decoration:none;display:inline-block;font-size:14px;">Chat on WhatsApp</a>
              </div>
              <hr style="border:none;border-top:1px solid rgba(255,255,255,0.1);margin:24px 0;" />
              <p style="color:#666;font-size:12px;">House of Jesse / HOJ Hostel &nbsp;|&nbsp; Ajah, Lagos</p>
            </div>
          `,
        };
        await sendEmail({ to: resident.email, ...renewalEmail, type: "renewal" });
      }

      if (resident.phone) {
        try {
          const approvalSetting = await prisma.setting.findUnique({
            where: { key: "email_booking_approved" },
          });
          const paymentInstructionsText = approvalSetting?.value?.trim()
            ? stripHtmlToPlainText(approvalSetting.value.trim())
            : "Please pay directly to HOJ Hostel management and send your payment receipt here on WhatsApp.";

          const roomLabel = resident.room?.roomNumber ? ` (${resident.room.roomNumber})` : "";
          const houseLabel = resident.listing?.house?.name
            ? ` at ${resident.listing.house.name}`
            : "";

          const waMsg = [
            `Your stay renewal at HOJ Hostel for ${resident.listing?.title || "Room"}${roomLabel}${houseLabel} is APPROVED.`,
            `Extension: ${extensionCount} ${durationLabel}${extensionCount > 1 ? "s" : ""} | Amount Due: ₦${pricing.finalAmount.toLocaleString()}${
              pricing.loyaltyEligible
                ? ` (3% VIP -₦${pricing.discountApplied.toLocaleString()})`
                : ""
            } | New Due Date: ${newDueDate.toDateString()}.`,
            `Payment Instructions: ${paymentInstructionsText}`,
          ].join(" ");

          await sendBroadcastTemplateMessage(resident.phone, resident.name, waMsg);
        } catch (waErr: any) {
          console.warn("[Resident Renewal WhatsApp] Skipped:", waErr.message);
        }
      }

      await sendTelegramNotification(
        `🔄 <b>Stay Renewed</b>\n<b>Resident:</b> ${resident.name}\n<b>Extension:</b> ${extensionCount} ${durationLabel}${
          extensionCount > 1 ? "s" : ""
        }\n<b>Amount:</b> ₦${pricing.finalAmount.toLocaleString()}${
          pricing.loyaltyEligible ? ` (3% Loyalty -₦${pricing.discountApplied.toLocaleString()})` : ""
        }\n<b>New Due Date:</b> ${newDueDate.toDateString()}`
      );

      return NextResponse.json({
        ...renewed,
        pricing,
      });
    }

    const updated = await prisma.resident.update({
      where: { id: params.id },
      data: {
        ...rest,
        ...(newStatus ? { status: newStatus } : {}),
      },
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error("[Resident Update] Error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || (session.user.role !== "ADMIN" && session.user.role !== "SUPER_ADMIN")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    const resident = await prisma.resident.findUnique({ where: { id: params.id } });

    await prisma.resident.delete({ where: { id: params.id } });

    if (resident?.listingId) {
      const activeCount = await prisma.resident.count({
        where: {
          listingId: resident.listingId,
          status: { in: ["ACTIVE", "OVERDUE"] },
          id: { not: resident.id },
        },
      });

      const listing = await prisma.listing.findUnique({ where: { id: resident.listingId } });
      if (listing) {
        await prisma.listing.update({
          where: { id: resident.listingId },
          data: {
            occupied: activeCount,
            status: activeCount === 0 ? "AVAILABLE" : activeCount < listing.capacity ? "LIMITED" : "OCCUPIED",
          },
        });
      }
    }

    await syncRoomOccupancy(resident?.roomId || null);

    return NextResponse.json({ message: "Resident deleted" });
  } catch {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
