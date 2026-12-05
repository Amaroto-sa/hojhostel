import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { sendEmail, sendTelegramNotification } from "@/lib/email";
import { isIpRateLimited } from "@/lib/rate-limit";
import { formatNigerianNumber } from "@/lib/whatsapp-cloud";

export async function POST(request: Request) {
  try {
    const ip = request.headers.get("x-forwarded-for") || "unknown";
    if (isIpRateLimited(ip)) {
      return NextResponse.json(
        { error: "Too many requests. Please wait a minute before trying again." },
        { status: 429 }
      );
    }

    const body = await request.json();
    const { name, email, phone, subject, message, captchaAnswer, captchaInput } = body;

    // Simple Math Captcha Verification
    if (parseInt(captchaInput) !== parseInt(captchaAnswer)) {
      return NextResponse.json(
        { error: "Invalid captcha answer. Please try again." },
        { status: 400 }
      );
    }

    const sanitize = (str: string) => {
      if (!str) return "";
      return str.replace(/<[^>]*>?/gm, "").replace(/[<>]/g, "").trim();
    };

    const sanitizedData = {
      name: sanitize(name),
      email: sanitize(email),
      phone: phone ? sanitize(phone) : null,
      subject: sanitize(subject),
      message: sanitize(message),
    };

    if (
      !sanitizedData.name ||
      !sanitizedData.email ||
      !sanitizedData.subject ||
      !sanitizedData.message
    ) {
      return NextResponse.json(
        { error: "Missing required fields or invalid input" },
        { status: 400 }
      );
    }

    // Deep Database Rate Limiting: Prevent duplicate spam from the same person
    const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);
    const spamCheck = await prisma.inquiry.count({
      where: {
        email: sanitizedData.email,
        createdAt: { gte: fiveMinutesAgo },
      },
    });

    if (spamCheck >= 2) {
      return NextResponse.json(
        {
          error:
            "We have already received your inquiry. Please wait before submitting another one.",
        },
        { status: 429 }
      );
    }

    const inquiry = await prisma.inquiry.create({
      data: sanitizedData,
    });

    const [adminEmailSetting, publicContactSetting, whatsappSetting] = await Promise.all([
      prisma.setting.findUnique({ where: { key: "notification_email" } }),
      prisma.setting.findUnique({ where: { key: "contact_email" } }),
      prisma.setting.findUnique({ where: { key: "whatsapp_number" } }),
    ]);

    const adminEmail =
      adminEmailSetting?.value?.trim() || process.env.ADMIN_EMAIL || "info@hojhostel.com";
    const publicContactEmail = publicContactSetting?.value?.trim() || "info@hojhostel.com";
    const displayPhone = whatsappSetting?.value?.trim() || "08145416775";
    const waDigits = formatNigerianNumber(displayPhone) || "2348145416775";
    const waLink = `https://wa.me/${waDigits}`;
    const siteUrl = process.env.NEXTAUTH_URL || "https://www.hojhostel.com";

    // 1. Notify Admin via Email FIRST
    try {
      await sendEmail({
        to: adminEmail,
        subject: `[INQUIRY] ${sanitizedData.subject} - ${sanitizedData.name}`,
        html: `
          <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;padding:24px;background:#f9f9fb;border-radius:16px;border:1px solid #e1e1e8;">
            <h1 style="color:#FF5A00;font-size:22px;">New Website Inquiry 📩</h1>
            <div style="background:#fff;padding:20px;border-radius:12px;margin:20px 0;box-shadow:0 2px 8px rgba(0,0,0,0.05);">
              <p><strong>Name:</strong> ${sanitizedData.name}</p>
              <p><strong>Email:</strong> ${sanitizedData.email}</p>
              <p><strong>Phone:</strong> ${sanitizedData.phone || "N/A"}</p>
              <p><strong>Subject:</strong> ${sanitizedData.subject}</p>
            </div>
            <div style="background:#fff;padding:20px;border-radius:12px;margin:20px 0;border-left:4px solid #FF5A00;">
              <p style="margin:0;font-size:13px;color:#666;">Message:</p>
              <p style="margin:8px 0 0;line-height:1.6;">${sanitizedData.message}</p>
            </div>
            <div style="text-align:center;margin-top:30px;">
              <a href="${siteUrl}/admin/inquiries" style="background:#111;color:#fff;padding:12px 24px;border-radius:30px;text-decoration:none;font-weight:bold;">View in Admin Panel</a>
            </div>
          </div>
        `,
        type: "inquiry_alert",
        replyTo: sanitizedData.email,
      });
    } catch (e) {
      console.error("Admin inquiry email notification failed:", e);
    }

    // 2. Notify via Telegram
    try {
      const notificationMsg = `📩 <b>New Website Inquiry</b>\n\n<b>From:</b> ${sanitizedData.name}\n<b>Email:</b> ${sanitizedData.email}\n<b>Phone:</b> ${sanitizedData.phone || "N/A"}\n<b>Subject:</b> ${sanitizedData.subject}\n\n<b>Message:</b>\n${sanitizedData.message}`;
      await sendTelegramNotification(notificationMsg);
    } catch (e) {
      console.error("Telegram notification failed:", e);
    }

    // 3. Send automated confirmation receipt email to the user (with hostel contact number)
    try {
      await sendEmail({
        to: sanitizedData.email,
        subject: "We have received your inquiry - HOJ Hostel",
        html: `
          <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;padding:24px;background:#0a0a0c;color:#f5f5f7;border-radius:16px;border:1px solid rgba(255,90,0,0.15);">
            <h1 style="color:#FF5A00;font-size:24px;margin-bottom:20px;">Inquiry Received</h1>
            <p style="font-size:16px;line-height:1.6;">Hi ${sanitizedData.name},</p>
            <p style="font-size:16px;line-height:1.6;">Thank you for contacting House of Jesse Hostel. We have successfully received your inquiry regarding <strong>"${sanitizedData.subject}"</strong>.</p>
            <div style="background:rgba(255,255,255,0.05);padding:20px;border-radius:12px;margin:24px 0;border-left:4px solid #FF5A00;">
              <p style="margin:0;font-size:14px;color:#ececf0;line-height:1.6;">Our support team will review your message and get back to you shortly.</p>
            </div>
            <p style="font-size:14px;color:#b1b1ba;line-height:1.6;">For urgent inquiries or immediate assistance, please call or message us on WhatsApp at <strong style="color:#FFB400;">${displayPhone}</strong>:</p>
            <div style="margin:16px 0;">
              <a href="${waLink}" style="background:#FF5A00;color:#111;font-weight:bold;padding:12px 24px;border-radius:30px;text-decoration:none;display:inline-block;font-size:14px;">Chat on WhatsApp (${displayPhone})</a>
            </div>
            <hr style="border:none;border-top:1px solid rgba(255,255,255,0.1);margin:24px 0;" />
            <p style="color:#888;font-size:12px;">House of Jesse / HOJ Hostel &nbsp;|&nbsp; ${displayPhone} &nbsp;|&nbsp; Ajah, Lagos</p>
          </div>
        `,
        type: "inquiry_confirmation",
        replyTo: publicContactEmail,
      });
    } catch (e) {
      console.error("Customer confirmation email failed:", e);
    }

    return NextResponse.json({ success: true, id: inquiry.id });
  } catch (error) {
    console.error("Inquiry route error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session || (session.user.role !== "ADMIN" && session.user.role !== "SUPER_ADMIN")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    const inquiries = await prisma.inquiry.findMany({
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json(inquiries);
  } catch {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
