import crypto from "crypto";

export interface SendWhatsAppInput {
  to: string;
  templateName: string;
  parameters: string[];
  fallbackText: string;
}

export interface SendWhatsAppResult {
  success: boolean;
  messageId?: string;
  error?: string;
}

export interface WhatsAppAdapter {
  readonly driverName: string;
  sendMessage(input: SendWhatsAppInput): Promise<SendWhatsAppResult>;
}

/**
 * Normalisasi nomor tujuan ke format internasional (62...).
 */
export function normalizeWhatsAppNumber(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (!digits) return "";
  if (digits.startsWith("0")) return `62${digits.slice(1)}`;
  return digits;
}

export class MockWhatsAppAdapter implements WhatsAppAdapter {
  readonly driverName = "mock";

  async sendMessage(input: SendWhatsAppInput): Promise<SendWhatsAppResult> {
    const clean = normalizeWhatsAppNumber(input.to);
    if (!clean || clean.length < 10) {
      return { success: false, error: "Nomor WhatsApp tujuan tidak valid." };
    }
    // Konvensi pengujian: nomor berakhiran 0000 mensimulasikan kegagalan gateway
    if (clean.endsWith("0000")) {
      return {
        success: false,
        error: "Simulasi gagal kirim gateway WhatsApp (nomor uji 0000).",
      };
    }

    const messageId = `wamid.mock_${Date.now()}_${crypto.randomBytes(4).toString("hex")}`;
    return { success: true, messageId };
  }
}

/**
 * Adaptor resmi WhatsApp Business Platform (Meta Cloud API).
 */
export class MetaWhatsAppAdapter implements WhatsAppAdapter {
  readonly driverName = "meta";

  async sendMessage(input: SendWhatsAppInput): Promise<SendWhatsAppResult> {
    const apiUrl = (process.env.WHATSAPP_API_URL || "https://graph.facebook.com/v20.0").replace(
      /\/$/,
      ""
    );
    const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID || "";
    const token = process.env.WHATSAPP_ACCESS_TOKEN || "";

    if (!phoneNumberId || !token) {
      return {
        success: false,
        error: "WHATSAPP_PHONE_NUMBER_ID dan WHATSAPP_ACCESS_TOKEN belum dikonfigurasi.",
      };
    }

    const to = normalizeWhatsAppNumber(input.to);
    try {
      const payload = input.templateName
        ? {
            messaging_product: "whatsapp",
            to,
            type: "template",
            template: {
              name: input.templateName,
              language: { code: "id" },
              components: [
                {
                  type: "body",
                  parameters: input.parameters.map((text) => ({ type: "text", text })),
                },
              ],
            },
          }
        : {
            messaging_product: "whatsapp",
            to,
            type: "text",
            text: { body: input.fallbackText },
          };

      const res = await fetch(`${apiUrl}/${phoneNumberId}/messages`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const json = (await res.json().catch(() => ({}))) as {
        messages?: Array<{ id?: string }>;
        error?: { message?: string };
      };

      if (!res.ok) {
        return {
          success: false,
          error: json.error?.message || `WhatsApp API error (${res.status})`,
        };
      }

      return {
        success: true,
        messageId: json.messages?.[0]?.id || `wamid.meta_${Date.now()}`,
      };
    } catch (err) {
      return {
        success: false,
        error: err instanceof Error ? err.message : "Gagal menghubungi WhatsApp Business API.",
      };
    }
  }
}

export function getWhatsAppAdapter(): WhatsAppAdapter {
  const driver = (process.env.WHATSAPP_DRIVER || "mock").toLowerCase();
  if (driver === "meta") {
    return new MetaWhatsAppAdapter();
  }
  return new MockWhatsAppAdapter();
}
