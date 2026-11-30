import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { sendEmail, sendTelegramNotification } from "@/lib/email";

export async function POST(request: Request) {
    try {
        const session = await getServerSession(authOptions);
        const body = await request.json();
        const { guestName, guestPhone, guestEmail, houseId, category, priority, subject, description } = body;

        const effectiveEmail = (guestEmail && String(guestEmail).trim()) || session?.user?.email || null;
        const effectiveName = (guestName && String(guestName).trim()) || session?.user?.name || "Resident";

        const complaint = await prisma.complaint.create({
            data: {
                userId: session?.user?.id || null,
                guestName: effectiveName,
                guestPhone: guestPhone || null,
                guestEmail: effectiveEmail,
                houseId: houseId || null,
                category: category || "MAINTENANCE",
                priority: priority || "MEDIUM",
                subject,
                description,
                status: "OPEN",
            },
            include: { house: true },
        });

        const houseLabel = complaint.house?.name || "HOJ Hostel";

        // 1. Automated confirmation email to the client
        if (effectiveEmail) {
            try {
                await sendEmail({
                    to: effectiveEmail,
                    subject: `Issue Report Received (${complaint.category}) — HOJ Hostel`,
                    html: `
                        <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;padding:24px;background:#14352b;color:#f7f1ea;border-radius:16px;">
                            <h1 style="color:#c9a15a;font-size:22px;margin-bottom:16px;">Maintenance &amp; Support Report Logged</h1>
                            <p style="font-size:15px;line-height:1.6;">Dear ${effectiveName},</p>
                            <p style="font-size:15px;line-height:1.6;">We have received your report regarding <strong>"${subject}"</strong> at <strong>${houseLabel}</strong>.</p>
                            <div style="background:rgba(255,255,255,0.08);padding:16px;border-radius:12px;margin:20px 0;border-left:4px solid #c9a15a;">
                                <p style="margin:0;font-size:14px;line-height:1.6;"><strong>Category:</strong> ${complaint.category}<br/><strong>Status:</strong> Open — Assigned to Management</p>
                            </div>
                            <p style="font-size:14px;line-height:1.6;">Our facility team has been notified and will attend to this promptly. For urgent matters, you can also reach the front desk via WhatsApp.</p>
                            <div style="margin:18px 0;">
                                <a href="{{WHATSAPP_LINK}}" style="background:#c9a15a;color:#0e2820;font-weight:bold;padding:12px 24px;border-radius:30px;text-decoration:none;display:inline-block;font-size:14px;">Contact Front Desk</a>
                            </div>
                        </div>
                    `,
                    type: "complaint_confirmation",
                });
            } catch (e) {
                console.error("Complaint confirmation email error:", e);
            }
        }

        // 2. Notify Admin via Telegram & Email
        try {
            await sendTelegramNotification(
                `🛠️ <b>New Resident Issue Report</b>\n<b>From:</b> ${effectiveName} (${guestPhone || "No phone"})\n<b>Location:</b> ${houseLabel}\n<b>Category:</b> ${complaint.category}\n<b>Subject:</b> ${subject}\n<b>Details:</b> ${description}`
            );
        } catch (e) {
            console.error("Complaint telegram alert error:", e);
        }

        return NextResponse.json(complaint);
    } catch (error) {
        console.error("Complaint error:", error);
        return new NextResponse(JSON.stringify({ error: "Internal server error" }), { status: 500 });
    }
}
