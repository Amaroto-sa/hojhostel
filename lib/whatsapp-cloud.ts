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
const DEFAULT_APPROVAL_TEMPLATE = "hoj_booking_approved";

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function htmlToMultilineText(input: string): string {
  return String(input || "")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|li|h[1-6]|tr)>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/\r\n/g, "\n");
}

/**
 * Strips HTML tags and converts line breaks into clean single-line separators
 * (safe for single-parameter Meta WhatsApp templates that disallow newlines).
 */
export function stripHtmlToPlainText(html: string): string {
  return htmlToMultilineText(html)
    .replace(/\n+/g, " · ")
    .replace(/(\s*·\s*){2,}/g, " · ")
    .replace(/\s+/g, " ")
    .replace(/^[\s·]+|[\s·]+$/g, "")
    .trim();
}

export interface ParsedPaymentDetails {
  accountName: string;
  accountNumber: string;
  bankName: string;
  hasStructuredBankDetails: boolean;
}

/**
 * Extracts structured bank details (Account Name, Account Number, Bank) from
 * the admin `email_booking_approved` setting while ignoring email prose/fluff.
 */
export function parsePaymentDetailsFromApprovalText(rawText: string): ParsedPaymentDetails {
  const normalized = htmlToMultilineText(rawText)
    .replace(/\s+(?=(?:Account\s*(?:Name|Number|No\.?)|Bank(?:\s*Name)?)\s*:)/gi, "\n");

  const accountNameMatch = normalized.match(/Account\s*Name\s*:\s*([^\n]+)/i);
  const accountNumberMatch = normalized.match(/Account\s*(?:Number|No\.?)\s*:\s*([^\n]+)/i);
  const bankMatch = normalized.match(/Bank(?:\s*Name)?\s*:\s*([^\n]+)/i);

  const cleanField = (val?: string) =>
    (val || "")
      .replace(/[*_`]+/g, "")
      .replace(/\s+/g, " ")
      .trim();

  const accountName = cleanField(accountNameMatch?.[1]);
  const accountNumber = cleanField(accountNumberMatch?.[1]);
  const bankName = cleanField(bankMatch?.[1]);

  return {
    accountName,
    accountNumber,
    bankName,
    hasStructuredBankDetails: Boolean(accountName && accountNumber && bankName),
  };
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
  let approvalTemplate = process.env.WHATSAPP_APPROVAL_TEMPLATE || DEFAULT_APPROVAL_TEMPLATE;

  try {
    const settings = await prisma.setting.findMany({
      where: {
        key: {
          in: [
            "whatsapp_broadcast_template",
            "whatsapp_rent_template",
            "whatsapp_approval_template",
          ],
        },
      },
    });
    for (const s of settings) {
      if (s.key === "whatsapp_broadcast_template" && s.value.trim()) {
        broadcastTemplate = s.value.trim();
      }
      if (s.key === "whatsapp_rent_template" && s.value.trim()) {
        rentTemplate = s.value.trim();
      }
      if (s.key === "whatsapp_approval_template" && s.value.trim()) {
        approvalTemplate = s.value.trim();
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
    approvalTemplate,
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

  // The broadcast line is a separate API number. Residents must always see the hostel's
  // real contact number, so append it to every broadcast body (read from admin Settings).
  let contactNumber = "08145416775";
  try {
    const s = await prisma.setting.findUnique({ where: { key: "whatsapp_number" } });
    if (s?.value?.trim()) contactNumber = s.value.trim();
  } catch {
    // keep default
  }
  const suffix = ` · Questions? Call/WhatsApp ${contactNumber}`;
  const body = String(message || "").trim();
  const alreadyHasNumber = body.replace(/\D/g, "").includes(contactNumber.replace(/\D/g, "").slice(-10));
  const finalMessage = alreadyHasNumber ? body : `${body.slice(0, 800)}${suffix}`;

  return sendWhatsAppTemplate(toPhone, templateName, [firstName, finalMessage]);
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

export interface BookingApprovalWhatsAppInput {
  toPhone: string;
  recipientName: string;
  headline: string;
  referenceLabel: string;
  amountLabel: string;
  dueDateLabel: string;
  approvalSettingText?: string;
}

/**
 * Sends a structured multi-line booking/renewal approval notification with payment
 * instructions via `hoj_booking_approved`, falling back cleanly to `appointment_reminder`
 * if the template is pending review or if custom payment instructions lack bank fields.
 */
export async function sendBookingApprovalTemplateMessage(input: BookingApprovalWhatsAppInput) {
  const config = await getWhatsAppConfig();
  const firstName = (input.recipientName || "Resident").trim().split(/\s+/)[0] || "Resident";
  const parsed = parsePaymentDetailsFromApprovalText(input.approvalSettingText || "");

  if (parsed.hasStructuredBankDetails) {
    try {
      return await sendWhatsAppTemplate(input.toPhone, config.approvalTemplate, [
        firstName,
        input.headline,
        input.referenceLabel,
        input.amountLabel,
        input.dueDateLabel,
        parsed.accountName,
        parsed.accountNumber,
        parsed.bankName,
      ]);
    } catch {
      // Fall through cleanly to appointment_reminder if template is still pending Meta review
    }
  }

  const paymentSummary = parsed.hasStructuredBankDetails
    ? `Account Name: ${parsed.accountName} · Account Number: ${parsed.accountNumber} · Bank: ${parsed.bankName}`
    : input.approvalSettingText?.trim()
    ? stripHtmlToPlainText(input.approvalSettingText)
    : "Pay directly to HOJ Hostel management and send your receipt on WhatsApp.";

  const fallbackBody = [
    input.headline,
    `Ref: ${input.referenceLabel} · Amount: ${input.amountLabel} · Due: ${input.dueDateLabel}`,
    `Pay To: ${paymentSummary}`,
    `Send your receipt on WhatsApp for confirmation. House rules sent to email.`,
  ].join(" | ");

  return sendBroadcastTemplateMessage(input.toPhone, firstName, fallbackBody);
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
