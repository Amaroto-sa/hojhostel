import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendEmail, sendTelegramNotification } from "@/lib/email";
import {
  formatNigerianNumber,
  sendRentReminderTemplateMessage,
  sleep,
} from "@/lib/whatsapp-cloud";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(request: Request) {
  try {
    // Authenticate CRON request from Vercel (fail-closed if CRON_SECRET is missing)
    const authHeader = request.headers.get("Authorization");
    const expectedSecret = process.env.CRON_SECRET;
    if (!expectedSecret || authHeader !== `Bearer ${expectedSecret}`) {
      return NextResponse.json({ error: "Unauthorized cron request" }, { status: 401 });
    }

    const now = new Date();
    const twoDaysFromNow = new Date(now);
    twoDaysFromNow.setDate(twoDaysFromNow.getDate() + 2);

    // Avoid sending duplicate reminders within 20 hours
    const cooldownCutoff = new Date(now.getTime() - 20 * 60 * 60 * 1000);

    // 1. Fetch OVERDUE residents (active whose due date has passed)
    const overdueResidents = await prisma.resident.findMany({
      where: {
        status: "ACTIVE",
        dueDate: { lt: now },
      },
      include: { listing: { include: { house: true } }, room: true },
    });

    // 2. Fetch residents whose rent/check-out is DUE WITHIN 2 DAYS
    const upcomingResidents = await prisma.resident.findMany({
      where: {
        status: "ACTIVE",
        dueDate: {
          gte: now,
          lte: twoDaysFromNow,
        },
        OR: [{ lastReminderSentAt: null }, { lastReminderSentAt: { lt: cooldownCutoff } }],
      },
      include: { listing: { include: { house: true } }, room: true },
    });

    const emailPromises: Promise<unknown>[] = [];
    const whatsappLogs: {
      residentId: string;
      phone: string;
      status: string;
      error: string | null;
      messageId: string | null;
    }[] = [];

    let whatsappSent = 0;
    let whatsappFailed = 0;

    // Helper to dispatch both WhatsApp template and Email
    const notifyResident = async (
      resident: (typeof overdueResidents)[number],
      isOverdue: boolean
    ) => {
      const roomPart = resident.room?.roomNumber ? ` (${resident.room.roomNumber})` : "";
      const accommodationLabel = `${resident.listing?.title || "Hostel Stay"}${roomPart} at ${
        resident.listing?.house?.name || "HOJ Hostel"
      }`;
      const dueDateLabel = new Date(resident.dueDate).toDateString();

      // WhatsApp reminder via approved `hoj_rent_reminder` template
      if (resident.phone) {
        const formattedPhone = formatNigerianNumber(resident.phone);
        if (!formattedPhone) {
          whatsappFailed++;
          whatsappLogs.push({
            residentId: resident.id,
            phone: resident.phone,
            status: "FAILED",
            error: `Invalid phone number format (${resident.phone}). Update resident phone to a valid 11-digit Nigerian number.`,
            messageId: null,
          });
        } else {
          try {
            const res = await sendRentReminderTemplateMessage(
              formattedPhone,
              resident.name,
              accommodationLabel,
              isOverdue ? `${dueDateLabel} (OVERDUE)` : dueDateLabel
            );
            const msgId = res.messages?.[0]?.id || null;
            whatsappSent++;
            whatsappLogs.push({
              residentId: resident.id,
              phone: formattedPhone,
              status: msgId ? "SENT" : "FAILED",
              error: msgId ? null : "No message ID returned",
              messageId: msgId,
            });
          } catch (err: any) {
            whatsappFailed++;
            whatsappLogs.push({
              residentId: resident.id,
              phone: formattedPhone,
              status: "FAILED",
              error: err.message || "WhatsApp template send failed",
              messageId: null,
            });
          }
          await sleep(250);
        }
      }

      // Email reminder
      if (resident.email) {
        emailPromises.push(
          sendEmail({
            to: resident.email,
            subject: isOverdue
              ? "OVERDUE NOTICE: Hostel Rent Expired — HOJ Hostel"
              : "Reminder: Hostel Rent Due in 2 Days — HOJ Hostel",
            html: isOverdue
              ? `<div style="font-family:sans-serif;max-width:600px;margin:0 auto;padding:24px;background:#0a0a0c;color:#f5f5f7;border-radius:16px;">
                    <h2 style="color:#ef4444;">Rent Overdue Notice</h2>
                    <p>Dear <b>${resident.name}</b>,</p>
                    <p>Your rent for <b>${accommodationLabel}</b> expired on <b>${dueDateLabel}</b>.</p>
                    <p>Please renew your stay immediately at the Admin office or via our QR renewal portal to avoid inconvenience.</p>
                    <p style="margin-top:20px;"><a href="{{WHATSAPP_LINK}}" style="background:#ff7a1a;color:#111;padding:10px 20px;border-radius:24px;text-decoration:none;font-weight:bold;">Contact Management</a></p>
                  </div>`
              : `<div style="font-family:sans-serif;max-width:600px;margin:0 auto;padding:24px;background:#0a0a0c;color:#f5f5f7;border-radius:16px;">
                    <h2 style="color:#ff7a1a;">Upcoming Renewal / Check-Out (2 Days Prior)</h2>
                    <p>Dear <b>${resident.name}</b>,</p>
                    <p>This is a friendly automated reminder that your stay at <b>${accommodationLabel}</b> is due for renewal or check-out on <b>${dueDateLabel}</b>.</p>
                    <p>Kindly visit the manager&apos;s office or scan the reception QR code to renew your stay.</p>
                    <p style="margin-top:20px;"><a href="{{WHATSAPP_LINK}}" style="background:#ff7a1a;color:#111;padding:10px 20px;border-radius:24px;text-decoration:none;font-weight:bold;">Chat on WhatsApp</a></p>
                  </div>`,
            type: isOverdue ? "cron_overdue" : "cron_reminder",
          })
        );
      }
    };

    for (const resident of overdueResidents) {
      await prisma.resident.update({
        where: { id: resident.id },
        data: { status: "OVERDUE", lastReminderSentAt: now },
      });
      await notifyResident(resident, true);
    }

    for (const resident of upcomingResidents) {
      await prisma.resident.update({
        where: { id: resident.id },
        data: { lastReminderSentAt: now },
      });
      await notifyResident(resident, false);
    }

    // Record automated WhatsApp reminders in Broadcast log for admin visibility
    if (whatsappLogs.length > 0) {
      await prisma.broadcast.create({
        data: {
          message: `Automated 2-day renewal & overdue reminders (${upcomingResidents.length} due soon, ${overdueResidents.length} overdue)`,
          templateName: process.env.WHATSAPP_RENT_TEMPLATE || "hoj_rent_reminder",
          type: "CRON_REMINDER",
          status:
            whatsappFailed === 0
              ? "COMPLETED"
              : whatsappSent === 0
              ? "FAILED"
              : "COMPLETED_WITH_ERRORS",
          recipients: {
            create: whatsappLogs,
          },
        },
      });
    }

    // Notify Admin of upcoming 2-day renewals/check-outs and overdue residents
    if (upcomingResidents.length > 0 || overdueResidents.length > 0) {
      const upcomingListText = upcomingResidents
        .map(
          (r) =>
            `• ${r.name} (${r.listing?.title || "Room"}${r.room?.roomNumber ? ` - ${r.room.roomNumber}` : ""}) — Due ${new Date(
              r.dueDate
            ).toDateString()}`
        )
        .join("\n");

      const overdueListText = overdueResidents
        .map(
          (r) =>
            `• ${r.name} (${r.listing?.title || "Room"}${r.room?.roomNumber ? ` - ${r.room.roomNumber}` : ""}) — Expired ${new Date(
              r.dueDate
            ).toDateString()}`
        )
        .join("\n");

      await sendTelegramNotification(
        `⏰ <b>Daily 2-Day Renewal & Check-Out Alert</b>\n\n` +
          (upcomingResidents.length > 0
            ? `<b>Due in ≤ 2 Days (${upcomingResidents.length}):</b>\n${upcomingListText}\n\n`
            : "") +
          (overdueResidents.length > 0
            ? `<b>Newly Overdue (${overdueResidents.length}):</b>\n${overdueListText}`
            : "")
      );

      const adminEmailSetting = await prisma.setting.findUnique({ where: { key: "notification_email" } });
      const adminEmail = adminEmailSetting?.value || process.env.ADMIN_EMAIL;
      if (adminEmail) {
        emailPromises.push(
          sendEmail({
            to: adminEmail,
            subject: `[HOJ Alert] ${upcomingResidents.length} Due in 2 Days · ${overdueResidents.length} Overdue`,
            html: `<div style="font-family:sans-serif;max-width:600px;margin:0 auto;padding:24px;color:#111;background:#f9f9fb;border-radius:12px;">
                    <h2 style="color:#ff7a1a;">2-Day Renewal &amp; Check-Out Summary</h2>
                    ${
                      upcomingResidents.length > 0
                        ? `<h3>Due Within 2 Days (${upcomingResidents.length})</h3><pre style="white-space:pre-wrap;font-family:sans-serif;">${upcomingListText}</pre>`
                        : ""
                    }
                    ${
                      overdueResidents.length > 0
                        ? `<h3 style="color:#dc2626;">Moved to Overdue Today (${overdueResidents.length})</h3><pre style="white-space:pre-wrap;font-family:sans-serif;">${overdueListText}</pre>`
                        : ""
                    }
                  </div>`,
            type: "cron_admin_digest",
          })
        );
      }
    }

    await Promise.allSettled(emailPromises);

    return NextResponse.json({
      success: true,
      overdueFlipped: overdueResidents.length,
      remindersSent: upcomingResidents.length,
      whatsappSent,
      whatsappFailed,
    });
  } catch (error: any) {
    console.error("[CRON Engine] Error:", error.message);
    return NextResponse.json({ error: "CRON Engine failed" }, { status: 500 });
  }
}
