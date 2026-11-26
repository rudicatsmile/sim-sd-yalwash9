import { describe, expect, it } from "vitest";
import { MockWhatsAppAdapter, normalizeWhatsAppNumber } from "@/lib/whatsapp/adapter";

describe("Fase 5 - Adaptor WhatsApp & Normalisasi Nomor", () => {
  it("normalisasi nomor lokal 08xx ke format 628xx", () => {
    expect(normalizeWhatsAppNumber("0812-3456-7890")).toBe("6281234567890");
    expect(normalizeWhatsAppNumber("+62 813 1111 2222")).toBe("6281311112222");
  });

  it("FR-WA-02 & FR-WA-03: MockWhatsAppAdapter mengembalikan messageId pada nomor valid dan gagal pada nomor uji 0000", async () => {
    const adapter = new MockWhatsAppAdapter();
    const ok = await adapter.sendMessage({
      to: "08123456789",
      templateName: "info_tugas_siswa",
      parameters: ["Ahmad", "MTK", "Latihan"],
      fallbackText: "Tugas baru",
    });
    expect(ok.success).toBe(true);
    expect(ok.messageId).toMatch(/^wamid\.mock_/);

    const fail = await adapter.sendMessage({
      to: "081200000000",
      templateName: "info_tugas_siswa",
      parameters: ["Ahmad", "MTK", "Latihan"],
      fallbackText: "Tugas baru",
    });
    expect(fail.success).toBe(false);
    expect(fail.error).toBeTruthy();
  });
});
