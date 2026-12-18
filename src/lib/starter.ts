import type { Model } from "./sikk";

// The shared gateway is resolved only on the server; no provider credentials here.
export const STARTER_MODELS: Model[] = [
  { id: "silk-default", name: "Silk Gateway", baseUrl: "", apiKey: "", model: "default", transport: "starter" },
];
export const STARTER_MODEL_IDS = new Set(STARTER_MODELS.map((model) => model.model));
