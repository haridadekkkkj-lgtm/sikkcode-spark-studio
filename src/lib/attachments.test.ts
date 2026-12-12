import { describe, expect, it } from "vitest";
import { readAttachment } from "./attachments";

const file = (name: string, text: string) => ({ name, size: text.length, type: "", text: async () => text }) as File;
describe("anexos", () => {
  it("preserva código completo e o nome do arquivo", async () => {
    expect(await readAttachment(file("App.tsx", "export default () => null"))).toEqual({ kind: "text", file: { name: "App.tsx", text: "export default () => null" } });
  });
  it("rejeita binário em vez de enviar caracteres corrompidos", async () => {
    await expect(readAttachment(file("data.bin", "a\u0000b"))).rejects.toThrow("texto");
  });
  it("rejeita formatos compactados explicitamente", async () => {
    await expect(readAttachment(file("site.zip", "zip"))).rejects.toThrow("formato não suportado");
  });
});