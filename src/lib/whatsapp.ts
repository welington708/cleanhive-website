type QuoteNotification = {
  requestId: string;
  name: string;
  phone: string;
  email: string;
  location: string;
  service: string;
  preferredDate: string;
  squareFeet: string;
  notes: string;
};

type WhatsAppConfig = {
  apiVersion: string;
  accessToken: string;
  phoneNumberId: string;
  adminNumber: string;
  templateName: string;
  templateLanguage: string;
};

const REQUIRED_WHATSAPP_ENV = [
  "WHATSAPP_ACCESS_TOKEN",
  "WHATSAPP_PHONE_NUMBER_ID",
  "WHATSAPP_ADMIN_NUMBER",
] as const;

function readWhatsAppConfig(): WhatsAppConfig | null {
  const configuredValues = REQUIRED_WHATSAPP_ENV.filter((name) => process.env[name]);
  if (configuredValues.length === 0) return null;

  const missingValues = REQUIRED_WHATSAPP_ENV.filter((name) => !process.env[name]);
  if (missingValues.length > 0) {
    throw new Error(`WhatsApp is partially configured. Missing: ${missingValues.join(", ")}`);
  }

  const apiVersion = process.env.WHATSAPP_GRAPH_API_VERSION || "v27.0";
  const adminNumber = process.env.WHATSAPP_ADMIN_NUMBER!.replace(/\D/g, "");
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID!;
  const templateName = process.env.WHATSAPP_TEMPLATE_NAME || "new_quote_request";
  const templateLanguage = process.env.WHATSAPP_TEMPLATE_LANGUAGE || "pt_BR";

  if (!/^v\d+\.\d+$/.test(apiVersion)) throw new Error("WHATSAPP_GRAPH_API_VERSION is invalid.");
  if (!/^\d+$/.test(phoneNumberId)) throw new Error("WHATSAPP_PHONE_NUMBER_ID must contain digits only.");
  if (!/^\d{8,15}$/.test(adminNumber)) throw new Error("WHATSAPP_ADMIN_NUMBER must be a valid international number.");
  if (!/^[a-z0-9_]+$/.test(templateName)) throw new Error("WHATSAPP_TEMPLATE_NAME must use lowercase letters, numbers, and underscores only.");
  if (!/^[a-z]{2}_[A-Z]{2}$/.test(templateLanguage)) throw new Error("WHATSAPP_TEMPLATE_LANGUAGE must use a locale such as pt_BR or en_US.");

  return {
    apiVersion,
    accessToken: process.env.WHATSAPP_ACCESS_TOKEN!,
    phoneNumberId,
    adminNumber,
    templateName,
    templateLanguage,
  };
}

function templateText(value: string, fallback = "Não informado", maxLength = 500) {
  const normalized = value.trim() || fallback;
  return normalized.length > maxLength ? `${normalized.slice(0, maxLength - 1)}…` : normalized;
}

export async function sendWhatsAppQuoteNotification(quote: QuoteNotification) {
  const config = readWhatsAppConfig();
  if (!config) return { sent: false, reason: "not_configured" as const };

  const parameters = [
    templateText(quote.name, "Não informado", 100),
    templateText(quote.phone, "Não informado", 30),
    templateText(quote.email, "Não informado", 200),
    templateText(quote.location, "Não informado", 250),
    templateText(quote.service, "Não informado", 100),
    templateText(quote.preferredDate, "Não informada", 20),
    templateText(quote.squareFeet, "Não informado", 30),
    templateText(quote.notes, "Nenhuma", 400),
    templateText(quote.requestId, "Não informado", 50),
  ].map((text) => ({ type: "text", text }));

  const response = await fetch(`https://graph.facebook.com/${config.apiVersion}/${config.phoneNumberId}/messages`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${config.accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      recipient_type: "individual",
      to: config.adminNumber,
      type: "template",
      template: {
        name: config.templateName,
        language: { code: config.templateLanguage },
        components: [{ type: "body", parameters }],
      },
    }),
    signal: AbortSignal.timeout(10_000),
  });

  if (!response.ok) {
    const result = (await response.json().catch(() => null)) as { error?: { message?: string } } | null;
    throw new Error(`Meta API returned ${response.status}: ${result?.error?.message || "unknown error"}`);
  }

  return { sent: true as const };
}
