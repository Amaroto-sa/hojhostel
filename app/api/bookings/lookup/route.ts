import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getResidentLoyaltyStats, normalizeDigits } from "@/lib/loyalty";
import { isIpRateLimited } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

function maskPhone(phone: string): string {
  const cleaned = String(phone || "").trim();
  if (cleaned.length < 7) return "On file";
  return `${cleaned.slice(0, 4)}••••${cleaned.slice(-3)}`;
}

export async function GET(request: Request) {
  try {
    const ip = request.headers.get("x-forwarded-for") || "unknown";
    if (isIpRateLimited(ip, 15, 60000)) {
      return NextResponse.json(
        { error: "Too many lookup attempts. Please wait a minute." },
        { status: 429 }
      );
    }

    const session = await getServerSession(authOptions);
    const { searchParams } = new URL(request.url);
    const rawQuery = (searchParams.get("query") || "").trim();
    const isSelfSession = rawQuery === "me" && Boolean(session?.user?.email);

    const searchEmail =
      rawQuery === "me" ? session?.user?.email || "" : rawQuery.includes("@") ? rawQuery : "";
    const digits = rawQuery === "me" ? "" : normalizeDigits(rawQuery);
    const refCandidate = rawQuery.replace(/^#/, "").trim().toLowerCase();

    if (!searchEmail && digits.length < 7 && refCandidate.length < 6) {
      return NextResponse.json({ found: false });
    }

    // Search Resident first (active/overdue prioritized, then most recent)
    const residentConditions: any[] = [];
    if (searchEmail) {
      residentConditions.push({ email: { equals: searchEmail, mode: "insensitive" } });
    }
    if (digits.length >= 7) {
      residentConditions.push({ phone: { endsWith: digits.slice(-10) } });
    }

    let resident: any = null;
    if (residentConditions.length > 0) {
      resident = await prisma.resident.findFirst({
        where: { OR: residentConditions },
        include: {
          listing: { include: { house: true } },
          room: true,
          booking: { select: { idDocumentUrl: true, idStatus: true, emergencyContact: true, emergencyRel: true } },
        },
        orderBy: [{ status: "asc" }, { createdAt: "desc" }],
      });
    }

    // Fallback or supplement with Booking history (e.g. lookup by 8-char Booking Ref or prior booking)
    const bookingConditions: any[] = [];
    if (searchEmail) {
      bookingConditions.push({ residentEmail: { equals: searchEmail, mode: "insensitive" } });
    }
    if (digits.length >= 7) {
      bookingConditions.push({ residentPhone: { endsWith: digits.slice(-10) } });
    }
    if (refCandidate.length >= 6 && !searchEmail && digits.length < 7) {
      bookingConditions.push({ id: { endsWith: refCandidate } });
    }

    let priorBooking: any = null;
    if (bookingConditions.length > 0) {
      priorBooking = await prisma.booking.findFirst({
        where: { OR: bookingConditions },
        include: {
          listing: { include: { house: true } },
          room: true,
        },
        orderBy: { createdAt: "desc" },
      });
    }

    if (!resident && !priorBooking) {
      return NextResponse.json({ found: false });
    }

    const phoneToCheck = resident?.phone || priorBooking?.residentPhone || null;
    const emailToCheck = resident?.email || priorBooking?.residentEmail || null;

    // Check if any prior booking for this person has a stored ID document
    let hasIdOnFile = Boolean(resident?.booking?.idDocumentUrl || priorBooking?.idDocumentUrl);
    if (!hasIdOnFile && (phoneToCheck || emailToCheck)) {
      const idCheck = await prisma.booking.findFirst({
        where: {
          idDocumentUrl: { not: null },
          OR: [
            ...(emailToCheck ? [{ residentEmail: { equals: emailToCheck, mode: "insensitive" as const } }] : []),
            ...(phoneToCheck && normalizeDigits(phoneToCheck).length >= 7
              ? [{ residentPhone: { endsWith: normalizeDigits(phoneToCheck).slice(-10) } }]
              : []),
          ],
        },
        select: { id: true },
      });
      hasIdOnFile = Boolean(idCheck);
    }

    const loyalty = await getResidentLoyaltyStats({
      residentId: resident?.id,
      phone: phoneToCheck,
      email: emailToCheck,
    });

    const emergencyContact =
      resident?.emergencyContact || priorBooking?.emergencyContact || "";
    const emergencyRel = resident?.emergencyRel || priorBooking?.emergencyRel || "";
    const rawAddress = resident?.address || priorBooking?.residentAddress || "";
    const hasEmergencyOnFile = Boolean(emergencyContact && emergencyRel);

    return NextResponse.json({
      found: true,
      residentId: resident?.id || null,
      name: resident?.name || priorBooking?.residentName || "",
      phone: phoneToCheck || "",
      email: emailToCheck || "",
      address: isSelfSession ? rawAddress : "",
      emergencyContact: isSelfSession ? emergencyContact : "",
      emergencyRel: isSelfSession ? emergencyRel : "",
      emergencyContactMasked: hasEmergencyOnFile
        ? `${maskPhone(emergencyContact)} (${emergencyRel})`
        : "",
      hasIdOnFile,
      hasEmergencyOnFile,
      hasAddressOnFile: Boolean(rawAddress),
      currentStay: resident
        ? {
            residentId: resident.id,
            listingId: resident.listingId,
            listingTitle: resident.listing?.title || "",
            weeklyPrice: resident.listing?.price || 0,
            houseName: resident.listing?.house?.name || "",
            roomId: resident.roomId,
            roomNumber: resident.room?.roomNumber || null,
            dueDate: resident.dueDate,
            status: resident.status,
            duration: resident.duration,
            durationCount: resident.durationCount,
          }
        : priorBooking
        ? {
            residentId: null,
            listingId: priorBooking.listingId,
            listingTitle: priorBooking.listing?.title || "",
            weeklyPrice: priorBooking.listing?.price || 0,
            houseName: priorBooking.listing?.house?.name || "",
            roomId: priorBooking.roomId,
            roomNumber: priorBooking.room?.roomNumber || null,
            dueDate: null,
            status: priorBooking.status,
            duration: priorBooking.duration,
            durationCount: priorBooking.durationCount,
          }
        : null,
      loyalty,
    });
  } catch (error) {
    console.error("[Booking Lookup] Error:", error);
    return NextResponse.json({ error: "Lookup failed" }, { status: 500 });
  }
}
