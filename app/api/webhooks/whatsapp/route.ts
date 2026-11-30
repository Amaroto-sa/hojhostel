import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendWhatsAppText } from "@/lib/whatsapp-cloud";

const VERIFY_TOKEN = process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN;

// Prevent duplicate auto-replies to the same phone number within 10 minutes
const autoReplyCooldown = new Map<string, number>();
const COOLDOWN_MS = 10 * 60 * 1000;

function buildAutomatedWhatsAppReply(incomingText: string, senderName: string, siteUrl: string, supportPhone: string): string {
    const lower = incomingText.toLowerCase();
    const greeting = senderName ? `Hello ${senderName},` : "Hello,";

    if (lower.includes("renew") || lower.includes("extend") || lower.includes("due")) {
        return (
            `${greeting} thank you for messaging House of Jesse (HOJ Hostel).\n\n` +
            `You can extend or renew your stay in 3 clicks here:\n${siteUrl}/book?mode=renew\n\n` +
            `Returning residents have their details auto-filled (no ID re-upload needed), and 5+ renewals automatically unlock a 3% loyalty discount.\n\n` +
            `For direct assistance from our manager, please message or call +${supportPhone}.`
        );
    }

    if (lower.includes("price") || lower.includes("rate") || lower.includes("cost") || lower.includes("how much") || lower.includes("room") || lower.includes("bed")) {
        return (
            `${greeting} thank you for your interest in House of Jesse (HOJ Hostel), Olokonla, Ajah, Lagos.\n\n` +
            `Our weekly accommodation rates:\n` +
            `• 7 Bed Spaces (Shared): ₦30,000 / week\n` +
            `• 14 Bed Spaces (Shared): ₦40,000 / week\n` +
            `• Single Room A (Private): ₦40,000 / week\n` +
            `• Single Room B (Premium Private): ₦70,000 / week\n\n` +
            `Check real-time room availability or book online at:\n${siteUrl}/availability\n\n` +
            `For direct inquiries, contact our front desk on WhatsApp/Call: +${supportPhone}.`
        );
    }

    return (
        `${greeting} this is the automated notification line for House of Jesse (HOJ Hostel), Ajah, Lagos.\n\n` +
        `• New Booking: ${siteUrl}/book\n` +
        `• Extend / Renew Stay (3 Clicks): ${siteUrl}/book?mode=renew\n` +
        `• Live Room Availability: ${siteUrl}/availability\n\n` +
        `If you need to speak directly with the hostel manager, please reach our customer desk at +${supportPhone}.`
    );
}

// Meta verifies the webhook via GET request
export async function GET(req: NextRequest) {
    const searchParams = req.nextUrl.searchParams;
    const mode = searchParams.get("hub.mode");
    const token = searchParams.get("hub.verify_token");
    const challenge = searchParams.get("hub.challenge");

    if (mode === "subscribe" && token === VERIFY_TOKEN) {
        return new NextResponse(challenge, { status: 200 });
    }

    return new NextResponse("Forbidden", { status: 403 });
}

// Meta sends status updates and incoming messages via POST request
export async function POST(req: NextRequest) {
    try {
        const body = await req.json();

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
                                where: { messageId: messageId },
                                data: {
                                    status: dbStatus,
                                    error: status.errors ? JSON.stringify(status.errors) : null,
                                },
                            });
                        }
                    }

                    // 2. Handle incoming client messages with an automated response
                    if (value?.messages && value.messages.length > 0) {
                        const siteUrl = process.env.NEXTAUTH_URL || "https://hojhostel.vercel.app";
                        const waSetting = await prisma.setting
                            .findUnique({ where: { key: "whatsapp_number" } })
                            .catch(() => null);
                        const supportPhone = (waSetting?.value || "2348145416775").replace(/\D/g, "");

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

                            const replyText = buildAutomatedWhatsAppReply(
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
