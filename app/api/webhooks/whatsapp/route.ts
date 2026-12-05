import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendWhatsAppText } from "@/lib/whatsapp-cloud";

const VERIFY_TOKEN = process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN;

// Prevent duplicate auto-replies to the same phone number within 10 minutes
const autoReplyCooldown = new Map<string, number>();
const COOLDOWN_MS = 10 * 60 * 1000;

function verifyMetaSignature(rawBody: string, signatureHeader: string | null): boolean {
  const appSecret = process.env.WHATSAPP_APP_SECRET;
  if (!appSecret) return true; // Only enforce when WHATSAPP_APP_SECRET is configured
  if (!signatureHeader || !signatureHeader.startsWith("sha256=")) return false;

  const expected =
    "sha256=" + crypto.createHmac("sha256", appSecret).update(rawBody, "utf8").digest("hex");
  const expectedBuf = Buffer.from(expected, "utf8");
  const actualBuf = Buffer.from(signatureHeader, "utf8");
  if (expectedBuf.length !== actualBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, actualBuf);
}

async function buildAutomatedWhatsAppReply(
  incomingText: string,
  senderName: string,
  siteUrl: string,
  supportPhone: string
): Promise<string> {
  const lower = incomingText.toLowerCase();
  const greeting = senderName ? `Hello ${senderName},` : "Hello,";

  if (lower.includes("renew") || lower.includes("extend") || lower.includes("due")) {
    return (
      `${greeting} thank you for messaging House of Jesse (HOJ Hostel).\n\n` +
      `You can extend or renew your stay in 3 clicks here:\n${siteUrl}/book?mode=renew\n\n` +
      `Returning residents have their details auto-filled (no ID re-upload needed), and 5+ renewals automatically unlock a 3% loyalty discount.\n\n` +
      `For direct assistance from our manager, please message or call ${supportPhone}.`
    );
  }

  if (
    lower.includes("price") ||
    lower.includes("rate") ||
    lower.includes("cost") ||
    lower.includes("how much") ||
    lower.includes("room") ||
    lower.includes("bed")
  ) {
    let rateLines = "";
    try {
      const listings = await prisma.listing.findMany({
        where: { isPublished: true },
        include: { house: { select: { name: true } } },
        orderBy: { price: "asc" },
      });
      if (listings.length > 0) {
        rateLines = listings
          .map(
            (l) =>
              `• ${l.title}${l.house?.name ? ` (${l.house.name})` : ""}: ₦${l.price.toLocaleString()} / week`
          )
          .join("\n");
      }
    } catch {
      // fall through to generic message
    }

    return (
      `${greeting} thank you for your interest in House of Jesse (HOJ Hostel), Olokonla, Ajah, Lagos.\n\n` +
      (rateLines
        ? `Our current weekly accommodation rates:\n${rateLines}\n\n`
        : `View our current weekly accommodation rates and live bed space availability here:\n`) +
      `Check real-time room availability or book online at:\n${siteUrl}/availability\n\n` +
      `For direct inquiries, contact our front desk on WhatsApp/Call: ${supportPhone}.`
    );
  }

  return (
    `${greeting} this is the automated notification line for House of Jesse (HOJ Hostel), Ajah, Lagos.\n\n` +
    `• New Booking: ${siteUrl}/book\n` +
    `• Extend / Renew Stay (3 Clicks): ${siteUrl}/book?mode=renew\n` +
    `• Live Room Availability: ${siteUrl}/availability\n\n` +
    `If you need to speak directly with the hostel manager, please reach our customer desk at ${supportPhone}.`
  );
}

// Meta verifies the webhook via GET request
export async function GET(req: NextRequest) {
  const searchParams = req.nextUrl.searchParams;
  const mode = searchParams.get("hub.mode");
  const token = searchParams.get("hub.verify_token");
  const challenge = searchParams.get("hub.challenge");

  if (mode === "subscribe" && VERIFY_TOKEN && token === VERIFY_TOKEN) {
    return new NextResponse(challenge, { status: 200 });
  }

  return new NextResponse("Forbidden", { status: 403 });
}

// Meta sends status updates and incoming messages via POST request
export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.text();
    const sigHeader = req.headers.get("x-hub-signature-256");

    if (!verifyMetaSignature(rawBody, sigHeader)) {
      return new NextResponse("Invalid signature", { status: 401 });
    }

    const body = JSON.parse(rawBody);

    if (body.object === "whatsapp_business_account") {
      for (const entry of body.entry || []) {
        for (const change of entry.changes || []) {
          const value = change.value;

          // 1. Handle message statuses (sent, delivered, read, failed)
          if (value?.statuses && value.statuses.length > 0) {
            for (const status of value.statuses) {
              const messageId = status.id;
              const statusType = status.status;

              let dbStatus = "SENT";
              if (statusType === "delivered") dbStatus = "DELIVERED";
              if (statusType === "read") dbStatus = "READ";
              if (statusType === "failed") dbStatus = "FAILED";

              await prisma.broadcastRecipient.updateMany({
                where: { messageId },
                data: {
                  status: dbStatus,
                  error: status.errors ? JSON.stringify(status.errors) : null,
                },
              });
            }
          }

          // 2. Handle incoming client messages with an automated response
          if (value?.messages && value.messages.length > 0) {
            const siteUrl = process.env.NEXTAUTH_URL || "https://www.hojhostel.com";
            const waSetting = await prisma.setting
              .findUnique({ where: { key: "whatsapp_number" } })
              .catch(() => null);
            const supportPhone = waSetting?.value?.trim() || "08145416775";

            for (const msg of value.messages) {
              const fromPhone = msg.from;
              if (!fromPhone) continue;

              const now = Date.now();
              const lastSent = autoReplyCooldown.get(fromPhone) || 0;
              if (now - lastSent < COOLDOWN_MS) continue;

              autoReplyCooldown.set(fromPhone, now);

              const senderName =
                value.contacts?.[0]?.profile?.name?.split(/\s+/)[0] || "";
              const incomingText =
                msg.text?.body || msg.button?.text || msg.interactive?.button_reply?.title || "";

              const replyText = await buildAutomatedWhatsAppReply(
                incomingText,
                senderName,
                siteUrl,
                supportPhone
              );

              try {
                await sendWhatsAppText(fromPhone, replyText);
              } catch (replyErr) {
                console.warn("[WhatsApp Webhook Auto-Reply] Failed:", replyErr);
              }
            }
          }
        }
      }
    }

    return new NextResponse("OK", { status: 200 });
  } catch (error) {
    console.error("Webhook processing error:", error);
    return new NextResponse("Error processing webhook", { status: 500 });
  }
}
