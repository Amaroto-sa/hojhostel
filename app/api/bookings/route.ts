import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { bookingSchema } from "@/lib/validations";
import {
  sendEmail,
  bookingSubmisionEmail,
  adminBookingNotificationEmail,
  sendTelegramNotification,
} from "@/lib/email";
import { isIpRateLimited } from "@/lib/rate-limit";
import {
  applyLoyaltyDiscount,
  calculateStayPrice,
  getResidentLoyaltyStats,
  normalizeDigits,
} from "@/lib/loyalty";

export async function GET(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status");

    if (session?.user?.role === "ADMIN" || session?.user?.role === "SUPER_ADMIN") {
      const bookings = await prisma.booking.findMany({
        where: status ? { status: status as any } : undefined,
        include: {
          user: { select: { name: true, email: true } },
          listing: { include: { house: true } },
          room: true,
        },
        orderBy: { createdAt: "desc" },
      });
      return NextResponse.json(bookings);
    }

    if (session?.user) {
      const bookings = await prisma.booking.findMany({
        where: { userId: session.user.id },
        include: {
          listing: { include: { house: true } },
          room: true,
        },
        orderBy: { createdAt: "desc" },
      });
      return NextResponse.json(bookings);
    }

    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  } catch {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const ip = request.headers.get("x-forwarded-for") || "unknown";
    if (isIpRateLimited(ip, 6, 60000)) {
      return NextResponse.json(
        { error: "Too many booking requests. Please wait a minute before trying again." },
        { status: 429 }
      );
    }

    const session = await getServerSession(authOptions);

    // Check if guest booking is enabled
    const authSetting = await prisma.setting.findUnique({ where: { key: "enable_guest_booking" } });
    const isGuestAllowed = authSetting?.value !== "false";

    const body = await request.json();
    const validated = bookingSchema.safeParse(body);

    if (!validated.success) {
      return NextResponse.json(
        { error: validated.error.errors[0].message },
        { status: 400 }
      );
    }

    const data = validated.data;

    // QR renewals / guest bookings can proceed when guest booking is allowed or user is signed in
    if (!session?.user && !isGuestAllowed && data.bookingType !== "RENEWAL") {
      return NextResponse.json({ error: "Please sign in to submit a booking" }, { status: 401 });
    }

    const listing = await prisma.listing.findUnique({
      where: { id: data.listingId },
      include: { house: true },
    });

    if (!listing) {
      return NextResponse.json({ error: "Listing not found" }, { status: 404 });
    }

    if (listing.status === "MAINTENANCE") {
      return NextResponse.json(
        { error: "This accommodation is currently under maintenance." },
        { status: 400 }
      );
    }

    // Resolve prior resident/booking records for returning-guest autofill & ID reuse
    const phoneDigits = normalizeDigits(data.residentPhone).slice(-10);
    const matchFilters: any[] = [];
    if (data.residentEmail) {
      matchFilters.push({ residentEmail: { equals: data.residentEmail.trim(), mode: "insensitive" } });
    }
    if (phoneDigits.length >= 7) {
      matchFilters.push({ residentPhone: { endsWith: phoneDigits } });
    }

    let priorBookingWithId: any = null;
    if (matchFilters.length > 0) {
      priorBookingWithId = await prisma.booking.findFirst({
        where: {
          OR: matchFilters,
          idDocumentUrl: { not: null },
        },
        orderBy: { createdAt: "desc" },
      });
    }

    let existingResident: any = null;
    if (data.existingResidentId) {
      existingResident = await prisma.resident.findUnique({
        where: { id: data.existingResidentId },
        include: { booking: true },
      });
    } else if (phoneDigits.length >= 7 || data.residentEmail) {
      existingResident = await prisma.resident.findFirst({
        where: {
          OR: [
            ...(data.residentEmail
              ? [{ email: { equals: data.residentEmail.trim(), mode: "insensitive" as const } }]
              : []),
            ...(phoneDigits.length >= 7 ? [{ phone: { endsWith: phoneDigits } }] : []),
          ],
        },
        include: { booking: true },
        orderBy: { createdAt: "desc" },
      });
    }

    const isReturningVerified = Boolean(priorBookingWithId?.idDocumentUrl || existingResident?.booking?.idDocumentUrl);

    // Enforce LIVE capacity check on NEW bookings (for RENEWAL of an existing stay in the same listing, allow extending)
    const isExtendingSameListing =
      data.bookingType === "RENEWAL" &&
      existingResident &&
      existingResident.listingId === data.listingId &&
      (existingResident.status === "ACTIVE" || existingResident.status === "OVERDUE");

    const liveOccupiedCount = await prisma.resident.count({
      where: {
        listingId: data.listingId,
        status: { in: ["ACTIVE", "OVERDUE"] },
      },
    });

    if (!isExtendingSameListing && liveOccupiedCount >= listing.capacity) {
      return NextResponse.json({ error: "This accommodation is fully occupied" }, { status: 400 });
    }

    // Resolve ID document (new upload or verified reuse)
    const effectiveIdDocumentUrl =
      (data.idDocumentUrl && data.idDocumentUrl.trim()) ||
      existingResident?.booking?.idDocumentUrl ||
      priorBookingWithId?.idDocumentUrl ||
      null;

    if (!effectiveIdDocumentUrl) {
      return NextResponse.json(
        { error: "Please upload a valid identification document (required for first-time bookings)." },
        { status: 400 }
      );
    }

    // Resolve emergency contact (required for first-time guests, optional/autofilled for returning guests)
    const effectiveEmergencyContact =
      (data.emergencyContact && data.emergencyContact.trim()) ||
      existingResident?.emergencyContact ||
      priorBookingWithId?.emergencyContact ||
      "";
    const effectiveEmergencyRel =
      (data.emergencyRel && data.emergencyRel.trim()) ||
      existingResident?.emergencyRel ||
      priorBookingWithId?.emergencyRel ||
      "";

    if (!isReturningVerified && (effectiveEmergencyContact.length < 7 || effectiveEmergencyRel.length < 2)) {
      return NextResponse.json(
        { error: "Please provide a valid emergency contact number and relationship." },
        { status: 400 }
      );
    }

    // Compute price + Loyalty 3% discount check (5+ prior renewals)
    const rawPrice = calculateStayPrice(listing.price, data.duration, data.durationCount);
    const loyalty = await getResidentLoyaltyStats({
      residentId: existingResident?.id,
      phone: data.residentPhone,
      email: data.residentEmail,
    });
    const pricing = applyLoyaltyDiscount(rawPrice, loyalty.renewalCount);

    const booking = await prisma.booking.create({
      data: {
        userId: session?.user?.id || null,
        listingId: data.listingId,
        roomId: data.roomId || existingResident?.roomId || null,
        bookingType: data.bookingType || "NEW",
        existingResidentId: existingResident?.id || null,
        referralSource: data.referralSource || (data.bookingType === "RENEWAL" ? "Returning Resident (QR)" : null),
        checkInDate: new Date(data.checkInDate),
        duration: data.duration,
        durationCount: data.durationCount,
        residentName: data.residentName,
        residentPhone: data.residentPhone,
        residentEmail: data.residentEmail,
        residentAddress:
          data.residentAddress ||
          existingResident?.address ||
          priorBookingWithId?.residentAddress ||
          null,
        emergencyContact: effectiveEmergencyContact || null,
        emergencyRel: effectiveEmergencyRel || null,
        notes: data.notes || null,
        totalPrice: pricing.finalAmount,
        discountApplied: pricing.discountApplied,
        status: "PENDING",
        idDocumentUrl: effectiveIdDocumentUrl,
        idStatus: isReturningVerified ? "APPROVED" : "PENDING",
      },
    });

    const clientEmail = data.residentEmail || session?.user?.email || null;
    const bookingRef = booking.id.substring(booking.id.length - 8).toUpperCase();
    const isVerified = !!session?.user;
    const notificationDetails = {
      bookingRef,
      customerName: data.residentName,
      customerEmail: clientEmail || "Not provided",
      listingTitle: listing.title,
      houseName: listing.house?.name || "HOJ Hostel",
      checkInDate: data.checkInDate,
      duration: data.duration,
      durationCount: data.durationCount,
      totalPrice: pricing.finalAmount,
      residentPhone: data.residentPhone,
      emergencyContact: effectiveEmergencyContact || "On file",
      emergencyRel: effectiveEmergencyRel || "On file",
      notes: [
        data.bookingType === "RENEWAL" ? "Type: STAY RENEWAL / EXTENSION" : "Type: NEW BOOKING",
        data.referralSource ? `Referral: ${data.referralSource}` : "",
        pricing.loyaltyEligible ? `Loyalty Discount: -₦${pricing.discountApplied.toLocaleString()} (3%)` : "",
        data.notes || "",
      ]
        .filter(Boolean)
        .join(" | "),
      isVerified,
    };

    // 1. Send Admin notification email FIRST (independent of customer email)
    try {
      const adminEmailSetting = await prisma.setting.findUnique({ where: { key: "notification_email" } });
      const notifyAdminEmail =
        adminEmailSetting?.value?.trim() || process.env.ADMIN_EMAIL || "info@hojhostel.com";

      const adminEmailOut = adminBookingNotificationEmail(notificationDetails);
      const adminSendRes = await sendEmail({
        to: notifyAdminEmail,
        ...adminEmailOut,
        type: "admin_notification",
      });
      if (!adminSendRes.success) {
        console.error("[Booking] Admin notification email failed:", adminSendRes.error);
      }
    } catch (adminErr) {
      console.error("[Booking] Admin notification error:", adminErr);
    }

    // 2. Send Customer confirmation email
    if (clientEmail) {
      try {
        const emailSetting = await prisma.setting.findUnique({ where: { key: "email_booking_received" } });
        const customerEmailData = bookingSubmisionEmail(
          data.residentName,
          listing.house?.name || "HOJ Hostel",
          emailSetting?.value || undefined,
          bookingRef
        );
        await sendEmail({ to: clientEmail, ...customerEmailData, type: "booking_confirmation" });
      } catch (clientErr) {
        console.error("[Booking] Customer confirmation email error:", clientErr);
      }
    }

    // 3. Send Telegram notification
    const telegramMsg = `
<b>🚨 ${data.bookingType === "RENEWAL" ? "New Renewal Request" : "New Booking Request"}</b>
<b>Resident:</b> ${data.residentName} (${isVerified ? "✅ account" : isReturningVerified ? "🔁 returning" : "🆕 guest"})
<b>Email:</b> ${clientEmail || "Not provided"}
<b>Phone:</b> ${data.residentPhone}
<b>Accommodation:</b> [${listing.title}] @ ${listing.house?.name || "HOJ Hostel"}
<b>Duration:</b> ${data.durationCount} ${data.duration.toLowerCase()}
<b>Total:</b> ₦${pricing.finalAmount.toLocaleString()}${pricing.discountApplied > 0 ? ` (3% Loyalty -₦${pricing.discountApplied.toLocaleString()})` : ""}
${data.referralSource ? `<b>Source:</b> ${data.referralSource}\n` : ""}<b>Check-in:</b> ${new Date(data.checkInDate).toDateString()}

<a href="${process.env.NEXTAUTH_URL || "https://www.hojhostel.com"}/admin/bookings">View in Admin Panel</a>
    `.trim();

    await sendTelegramNotification(telegramMsg);

    return NextResponse.json(booking, { status: 201 });
  } catch (error) {
    console.error("[Booking] Error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
