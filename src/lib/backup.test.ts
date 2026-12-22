import { describe, expect, it } from "vitest";
import { createBackup, parseBackup } from "./backup";
import { DEFAULT_PROFILE, DEFAULT_PREFERENCES } from "./sikk";
const data = { chats: [{ id: "a", title: "Teste", updated: 1, msgs: [{ role: "user" as const, content: "Olá" }], space: "real" as const }], memories: [{ id: "b", text: "Texto", created: 1 }], profile: DEFAULT_PROFILE, preferences: DEFAULT_PREFERENCES };
describe("backup local", () => {
  it("preserva conversas separadas e memórias ao restaurar", () => { expect(parseBackup(createBackup(data))).toMatchObject(data); });
  it("exclui chaves e conexões do arquivo", () => {
    const backup = createBackup({ ...data, models: [{ apiKey: "private-test-key" }], connectors: { key: "connector-test-key" } } as typeof data);
    expect(backup).not.toContain("private-test-key"); expect(backup).not.toContain("connector-test-key");
  });
  it("rejeita arquivos inválidos sem restaurar parcialmente", () => { expect(() => parseBackup('{"version":2}')).toThrow(); });
  it("preserva o arredondamento escolhido e aceita backups anteriores", () => {
    const rounded = { ...data, preferences: { ...data.preferences, borderRadius: 18 } };
    expect(parseBackup(createBackup(rounded)).preferences.borderRadius).toBe(18);
    const { borderRadius, ...legacy } = data.preferences;
    expect(parseBackup(createBackup({ ...data, preferences: legacy })).preferences.borderRadius).toBeUndefined();
  });
});
