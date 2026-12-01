/**
 * WhatsApp Cloud API Service
 *
 * Handles formatting Nigerian numbers, sanitizing template parameters,
 * sending Meta-approved templates (works outside 24h window), and sending
 * session text messages via the Meta Graph API.
 */

import { prisma } from "@/lib/prisma";

const DEFAULT_BROADCAST_TEMPLATE = "appointment_reminder";
const DEFAULT_RENT_TEMPLATE = "hoj_rent_reminder";

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Strips HTML tags (if an admin template contains HTML) and converts breaks to separators.
 */
export function stripHtmlToPlainText(html: string): string {
  return String(html || "")
    .replace(/<br\s*\/?>/gi, " · ")
    .replace(/<\/(p|div|li|h[1-6])>/gi, " · ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/(\s*·\s*){2,}/g, " · ")
    .replace(/\s+/g, " ")
    .replace(/^[\s·]+|[\s·]+$/g, "")
    .trim();
}

/**
 * Meta Cloud API rejects template text parameters containing newlines, tabs,
 * or 4+ consecutive spaces (#132018) and caps total template body length at 1024 chars.
 */
export function sanitizeTemplateParam(text: string, maxLen = 900): string {
  return String(text || "")
    .replace(/[\r\n\t\u00A0]+/g, " ")
    .replace(/\s{4,}/g, "   ")
    .trim()
    .slice(0, maxLen);
}

/**
 * Normalizes a Nigerian or international phone number to strict E.164 digits (no '+')
 * for the WhatsApp Cloud API. Returns "" if the number is malformed so invalid
 * local numbers (e.g. 10-digit '080...') are caught cleanly before calling Meta.
 */
export function formatNigerianNumber(phone: string): string {
  let cleaned = String(phone || "").replace(/\D/g, "");

  if (!cleaned) return "";

  if (cleaned.startsWith("00") && cleaned.length > 11) {
    cleaned = cleaned.slice(2);
  }

  if (/^2340[789]\d{9}$/.test(cleaned)) {
    cleaned = "234" + cleaned.slice(4);
  } else if (/^0[789]\d{9}$/.test(cleaned)) {
    cleaned = "234" + cleaned.slice(1);
  } else if (/^[789]\d{9}$/.test(cleaned)) {
    cleaned = "234" + cleaned;
  }

  if (cleaned.startsWith("234")) {
    return /^234[789]\d{9}$/.test(cleaned) ? cleaned : "";
  }

  if (cleaned.startsWith("0")) {
    return "";
  }

  return /^[1-9]\d{9,14}$/.test(cleaned) ? cleaned : "";
}

async function getWhatsAppConfig() {
  const accessToken = process.env.WHATSAPP_ACCESS_TOKEN;
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  const apiVersion = process.env.WHATSAPP_API_VERSION || "v20.0";

  let broadcastTemplate = process.env.WHATSAPP_BROADCAST_TEMPLATE || DEFAULT_BROADCAST_TEMPLATE;
  let rentTemplate = process.env.WHATSAPP_RENT_TEMPLATE || DEFAULT_RENT_TEMPLATE;

  try {
    const settings = await prisma.setting.findMany({
      where: {
        key: { in: ["whatsapp_broadcast_template", "whatsapp_rent_template"] },
      },
    });
    for (const s of settings) {
      if (s.key === "whatsapp_broadcast_template" && s.value.trim()) {
        broadcastTemplate = s.value.trim();
      }
      if (s.key === "whatsapp_rent_template" && s.value.trim()) {
        rentTemplate = s.value.trim();
      }
    }
  } catch {
    // Fall back to env/defaults if settings query fails
  }

  return {
    accessToken,
    phoneNumberId,
    apiVersion,
    baseUrl: `https://graph.facebook.com/${apiVersion}/${phoneNumberId}/messages`,
    broadcastTemplate,
    rentTemplate,
  };
}

/**
 * Sends a pre-approved Meta WhatsApp Template message with optional body parameters.
 */
export async function sendWhatsAppTemplate(
  toPhone: string,
  templateName: string,
  bodyParams: string[] = [],
  languageCode = "en_US"
) {
  const config = await getWhatsAppConfig();
  if (!config.accessToken || !config.phoneNumberId) {
    throw new Error("WhatsApp Cloud API credentials are not configured in environment variables");
  }

  const formattedPhone = formatNigerianNumber(toPhone);
  if (!formattedPhone) {
    throw new Error(`Invalid phone number: ${toPhone}`);
  }

  const templatePayload: Record<string, unknown> = {
    name: templateName,
    language: { code: languageCode },
  };

  if (bodyParams.length > 0) {
    templatePayload.components = [
      {
        type: "body",
        parameters: bodyParams.map((val) => ({
          type: "text",
          text: sanitizeTemplateParam(val) || "-",
        })),
      },
    ];
  }

  const payload = {
    messaging_product: "whatsapp",
    recipient_type: "individual",
    to: formattedPhone,
    type: "template",
    template: templatePayload,
  };

  const response = await fetch(config.baseUrl, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${config.accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  const data = await response.json();

  if (!response.ok) {
    const errMsg = data.error?.error_user_msg || data.error?.message || "Unknown Meta API error";
    const errDetails = data.error?.error_data?.details;
    const errCode = data.error?.code ? ` (#${data.error.code})` : "";
    const detailSuffix = errDetails && !errMsg.includes(errDetails) ? ` — ${errDetails}` : "";
    throw new Error(`WhatsApp API Error${errCode}: ${errMsg}${detailSuffix}`);
  }

  return data;
}

/**
 * Wraps an admin broadcast announcement inside the approved Meta template
 * (defaults to `appointment_reminder`: Hello {{1}}, {{2}} Warm regards, HOJ Hostel Management).
 */
export async function sendBroadcastTemplateMessage(
  toPhone: string,
  recipientName: string,
  message: string,
  templateNameOverride?: string
) {
  const config = await getWhatsAppConfig();
  const templateName = templateNameOverride?.trim() || config.broadcastTemplate;
  const firstName = (recipientName || "Resident").trim().split(/\s+/)[0] || "Resident";
  return sendWhatsAppTemplate(toPhone, templateName, [firstName, message]);
}

/**
 * Sends a structured rent renewal/check-out reminder using `hoj_rent_reminder`
 * (Hello {{1}}, This is a friendly reminder that your rent for {{2}} is due on {{3}}...).
 */
export async function sendRentReminderTemplateMessage(
  toPhone: string,
  residentName: string,
  accommodationLabel: string,
  dueDateLabel: string,
  templateNameOverride?: string
) {
  const config = await getWhatsAppConfig();
  const templateName = templateNameOverride?.trim() || config.rentTemplate;
  const firstName = (residentName || "Resident").trim().split(/\s+/)[0] || "Resident";
  const acc = accommodationLabel || "your HOJ Hostel stay";

  try {
    return await sendWhatsAppTemplate(toPhone, templateName, [firstName, acc, dueDateLabel]);
  } catch {
    // Fallback to the approved 2-parameter broadcast template (e.g. appointment_reminder)
    const fallbackBody = `This is a friendly reminder from HOJ Hostel that your stay for ${acc} is due for renewal or check-out on ${dueDateLabel}. Kindly renew online or at the reception desk.`;
    return await sendBroadcastTemplateMessage(toPhone, firstName, fallbackBody);
  }
}

/**
 * Sends a standard free-form text message.
 * Note: Only works if the recipient has messaged the business within the last 24 hours.
 */
export async function sendWhatsAppText(toPhone: string, message: string) {
  const config = await getWhatsAppConfig();
  if (!config.accessToken || !config.phoneNumberId) {
    throw new Error("WhatsApp Cloud API credentials are not configured in environment variables");
  }

  const formattedPhone = formatNigerianNumber(toPhone);
  if (!formattedPhone) {
    throw new Error(`Invalid phone number: ${toPhone}`);
  }

  const payload = {
    messaging_product: "whatsapp",
    recipient_type: "individual",
    to: formattedPhone,
    type: "text",
    text: {
      preview_url: false,
      body: message,
    },
  };

  const response = await fetch(config.baseUrl, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${config.accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  const data = await response.json();

  if (!response.ok) {
    const errMsg = data.error?.error_user_msg || data.error?.message || "Unknown Meta API error";
    const errDetails = data.error?.error_data?.details;
    const errCode = data.error?.code ? ` (#${data.error.code})` : "";
    const detailSuffix = errDetails && !errMsg.includes(errDetails) ? ` — ${errDetails}` : "";
    throw new Error(`WhatsApp API Error${errCode}: ${errMsg}${detailSuffix}`);
  }

  return data;
}
