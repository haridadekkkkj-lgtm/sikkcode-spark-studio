import { z } from "zod";
import type { Chat, MemoryEntry, Preferences, Profile } from "./sikk";

const message = z.object({ role: z.enum(["user", "assistant"]), content: z.string(), reasoning: z.string().optional(), images: z.array(z.object({ name: z.string(), url: z.string() })).optional(), media: z.array(z.object({ source: z.string(), title: z.string(), url: z.string(), image: z.string().optional(), description: z.string().optional() })).optional() });
const schema = z.object({
  version: z.literal(1),
  chats: z.array(z.object({ id: z.string(), title: z.string(), updated: z.number(), msgs: z.array(message), space: z.enum(["dev", "real"]).optional() })),
  memories: z.array(z.object({ id: z.string(), text: z.string(), created: z.number() })),
  profile: z.object({ aiImage: z.string(), userImage: z.string(), userName: z.string(), aiCallsUser: z.string(), instructions: z.string().optional() }),
  preferences: z.object({ primary: z.string(), secondary: z.string(), language: z.string(), webSearch: z.boolean(), questions: z.boolean(), imageModelId: z.string(), density: z.enum(["compact", "comfortable"]).optional(), codeFontSize: z.number().min(10).max(20).optional(), lineNumbers: z.boolean().optional(), borderRadius: z.number().min(0).max(24).optional() }),
});
export type BackupData = { chats: Chat[]; memories: MemoryEntry[]; profile: Profile; preferences: Preferences };
export function createBackup(data: BackupData) {
  // Deliberately excludes all model and connector credentials.
  return JSON.stringify(schema.parse({ version: 1, ...data }), null, 2);
}
export function parseBackup(text: string): BackupData {
  if (new TextEncoder().encode(text).length > 10 * 1024 * 1024) throw new Error("O backup deve ter no máximo 10 MB.");
  const parsed = schema.safeParse(JSON.parse(text));
  if (!parsed.success) throw new Error("Backup inválido ou de uma versão não suportada.");
  return parsed.data as BackupData;
}
