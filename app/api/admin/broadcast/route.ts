import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  formatNigerianNumber,
  sendBroadcastTemplateMessage,
  sendWhatsAppTemplate,
  sendWhatsAppText,
  sleep,
} from "@/lib/whatsapp-cloud";

export const maxDuration = 60;

async function fetchFormattedHistory() {
  const broadcasts = await prisma.broadcast.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      _count: { select: { recipients: true } },
      recipients: {
        select: { status: true, error: true, phone: true },
      },
    },
    take: 25,
  });

  return broadcasts.map((b) => {
    let sent = 0;
    let delivered = 0;
    let read = 0;
    let failed = 0;
    const errors: { phone: string; error: string }[] = [];

    b.recipients.forEach((r) => {
      if (r.status === "SENT") sent++;
      if (r.status === "DELIVERED") delivered++;
      if (r.status === "READ") read++;
      if (r.status === "FAILED") {
        failed++;
        if (r.error && errors.length < 5) {
          errors.push({ phone: r.phone, error: r.error });
        }
      }
    });

    sent = sent + delivered + read;

    return {
      id: b.id,
      message: b.message,
      templateName: b.templateName,
      type: b.type,
      status: b.status,
      createdAt: b.createdAt.toISOString(),
      totalRecipients: b._count.recipients,
      stats: { sent, delivered, read, failed },
      errors,
    };
  });
}

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user || (session.user.role !== "ADMIN" && session.user.role !== "SUPER_ADMIN")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const history = await fetchFormattedHistory();
    return NextResponse.json({ history });
  } catch (error) {
    console.error("Broadcast GET Error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user || (session.user.role !== "ADMIN" && session.user.role !== "SUPER_ADMIN")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { message, templateName, type, targetAudience, customNumbers } = body;

    const effectiveType = type || "TEMPLATE_MESSAGE";

    if (effectiveType === "CUSTOM" && !String(message || "").trim()) {
      return NextResponse.json({ error: "Message is required for custom text broadcasts." }, { status: 400 });
    }

    if (effectiveType === "TEMPLATE_MESSAGE" && !String(message || "").trim()) {
      return NextResponse.json({ error: "Please enter the announcement message to broadcast." }, { status: 400 });
    }

    if (effectiveType === "RAW_TEMPLATE" && !String(templateName || "").trim()) {
      return NextResponse.json({ error: "Template name is required for raw template broadcasts." }, { status: 400 });
    }

    if (effectiveType === "TEMPLATE" && !String(templateName || "").trim() && !String(message || "").trim()) {
      return NextResponse.json({ error: "Template name or message is required." }, { status: 400 });
    }

    // Fetch target audience with exact filtering (never silently fall back to wrong groups)
    let rawNumbers: { phone: string; name: string; residentId?: string }[] = [];

    if (targetAudience === "CUSTOM_NUMBERS" && customNumbers) {
      const parsed = String(customNumbers)
        .split(/[\n,]+/)
        .map((s) => s.trim())
        .filter(Boolean);
      rawNumbers = parsed.map((phone) => ({ phone, name: "Guest" }));
    } else if (targetAudience === "BOOKINGS") {
      const bookings = await prisma.booking.findMany({
        select: { residentPhone: true, residentName: true },
        orderBy: { createdAt: "desc" },
      });
      rawNumbers = bookings.map((b) => ({ phone: b.residentPhone, name: b.residentName }));
    } else if (targetAudience === "CHECKED_OUT_RESIDENTS" || targetAudience === "MOVED_OUT") {
      const checkedOut = await prisma.resident.findMany({
        where: { status: { in: ["MOVED_OUT", "INACTIVE"] } },
        select: { id: true, phone: true, name: true },
      });
      rawNumbers = checkedOut.map((r) => ({ phone: r.phone, name: r.name, residentId: r.id }));
    } else if (targetAudience === "OVERDUE_RESIDENTS") {
      const overdue = await prisma.resident.findMany({
        where: { status: "OVERDUE" },
        select: { id: true, phone: true, name: true },
      });
      rawNumbers = overdue.map((r) => ({ phone: r.phone, name: r.name, residentId: r.id }));
    } else if (targetAudience === "ALL_RESIDENTS") {
      const residents = await prisma.resident.findMany({
        select: { id: true, phone: true, name: true },
      });
      rawNumbers = residents.map((r) => ({ phone: r.phone, name: r.name, residentId: r.id }));
    } else if (targetAudience === "ALL") {
      const [residents, bookings, profiles] = await Promise.all([
        prisma.resident.findMany({ select: { id: true, phone: true, name: true } }),
        prisma.booking.findMany({ select: { residentPhone: true, residentName: true } }),
        prisma.customerProfile.findMany({
          select: { phone: true, user: { select: { name: true } } },
        }),
      ]);

      residents.forEach((r) => r.phone && rawNumbers.push({ phone: r.phone, name: r.name, residentId: r.id }));
      bookings.forEach((b) => b.residentPhone && rawNumbers.push({ phone: b.residentPhone, name: b.residentName }));
      profiles.forEach(
        (p) => p.phone && rawNumbers.push({ phone: p.phone, name: p.user?.name || "Resident" })
      );
    } else {
      // ACTIVE_RESIDENTS (strictly active + overdue current occupants if desired? Keep strictly ACTIVE as labeled)
      const activeResidents = await prisma.resident.findMany({
        where: { status: "ACTIVE" },
        select: { id: true, phone: true, name: true },
      });
      rawNumbers = activeResidents.map((r) => ({ phone: r.phone, name: r.name, residentId: r.id }));
    }

    if (rawNumbers.length === 0) {
      return NextResponse.json(
        {
          error:
            "No recipients found in the selected audience. Try selecting another audience group or entering custom numbers.",
        },
        { status: 404 }
      );
    }

    // Deduplicate numbers and normalize to 234...
    const uniqueRecipients = new Map<string, { residentId?: string; name: string }>();

    for (const r of rawNumbers) {
      if (r.phone) {
        const formatted = formatNigerianNumber(r.phone);
        if (formatted && !uniqueRecipients.has(formatted)) {
          uniqueRecipients.set(formatted, {
            residentId: r.residentId,
            name: r.name || "Resident",
          });
        }
      }
    }

    const recipientsList = Array.from(uniqueRecipients.entries());

    if (recipientsList.length === 0) {
      return NextResponse.json({ error: "No valid Nigerian/international phone numbers found." }, { status: 400 });
    }

    const broadcastTemplateUsed =
      effectiveType === "TEMPLATE_MESSAGE" || (effectiveType === "TEMPLATE" && Boolean(message))
        ? String(templateName || "").trim() || process.env.WHATSAPP_BROADCAST_TEMPLATE || "appointment_reminder"
        : templateName || null;

    // Create the Broadcast record
    const broadcast = await prisma.broadcast.create({
      data: {
        message: message || `Template: ${broadcastTemplateUsed}`,
        templateName: broadcastTemplateUsed,
        type: effectiveType,
        status: "PROCESSING",
        senderId: session.user.id,
      },
    });

    let sentCount = 0;
    let failCount = 0;
    let sampleError: string | null = null;
    const recipientRecords = [];

    for (let i = 0; i < recipientsList.length; i++) {
      const [phone, meta] = recipientsList[i];
      if (i > 0) {
        // Gentle drip-feed pacing to avoid burst throttling
        await sleep(350);
      }

      let status = "PENDING";
      let error: string | null = null;
      let messageId: string | null = null;

      try {
        let result;
        if (effectiveType === "TEMPLATE_MESSAGE") {
          result = await sendBroadcastTemplateMessage(
            phone,
            meta.name,
            String(message),
            templateName ? String(templateName) : undefined
          );
        } else if (effectiveType === "RAW_TEMPLATE") {
          result = await sendWhatsAppTemplate(phone, String(templateName));
        } else if (effectiveType === "TEMPLATE") {
          if (String(message || "").trim()) {
            result = await sendBroadcastTemplateMessage(
              phone,
              meta.name,
              String(message),
              templateName ? String(templateName) : undefined
            );
          } else {
            result = await sendWhatsAppTemplate(phone, String(templateName));
          }
        } else {
          result = await sendWhatsAppText(phone, String(message));
        }

        if (result.messages && result.messages.length > 0) {
          status = "SENT";
          messageId = result.messages[0].id;
          sentCount++;
        } else {
          status = "FAILED";
          error = "No message ID returned from Meta";
          if (!sampleError) sampleError = error;
          failCount++;
        }
      } catch (err: any) {
        status = "FAILED";
        error = err.message || "Unknown Meta API Error";
        if (!sampleError) sampleError = error;
        failCount++;
      }

      recipientRecords.push({
        broadcastId: broadcast.id,
        residentId: meta.residentId || null,
        phone,
        status,
        error,
        messageId,
      });
    }

    await prisma.broadcastRecipient.createMany({
      data: recipientRecords,
    });

    const finalStatus =
      failCount === 0 ? "COMPLETED" : sentCount === 0 ? "FAILED" : "COMPLETED_WITH_ERRORS";

    await prisma.broadcast.update({
      where: { id: broadcast.id },
      data: { status: finalStatus },
    });

    const history = await fetchFormattedHistory();

    return NextResponse.json({
      success: true,
      message: "Broadcast processed.",
      data: {
        broadcastId: broadcast.id,
        sent: sentCount,
        failed: failCount,
        total: recipientsList.length,
        sampleError,
        history,
      },
    });
  } catch (error: any) {
    console.error("Broadcast Error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
