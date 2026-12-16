import type { Model } from "./sikk";

// Public desktop route from the SpikerCode project. This identifier is documented
// as a public client id, not a private credential.
export const STARTER_BASE_URL = "https://spikergateway.borgesnatan09.workers.dev/desktop/v1";
export const STARTER_PUBLIC_ID = "spikercode-desktop";

export const STARTER_MODELS: Model[] = [
  { id: "starter-auto", name: "SpikerGateway Auto", baseUrl: STARTER_BASE_URL, apiKey: "", model: "auto", transport: "starter" },
  { id: "starter-super-vl", name: "Nemotron 3.5 Super VL", baseUrl: STARTER_BASE_URL, apiKey: "", model: "kilo/nvidia/nemotron-3.5-super-vl:free", transport: "starter" },
  { id: "starter-flint", name: "Flint v1.1", baseUrl: STARTER_BASE_URL, apiKey: "", model: "kilo/recursive/flint-v1.1:free", transport: "starter" },
  { id: "starter-ultra", name: "Nemotron 3 Ultra 550B", baseUrl: STARTER_BASE_URL, apiKey: "", model: "kilo/nvidia/nemotron-3-ultra-550b-a55b:free", transport: "starter" },
  { id: "starter-beam", name: "Beam Contributor", baseUrl: STARTER_BASE_URL, apiKey: "", model: "kilo/reflection/beam-contributor", transport: "starter" },
  { id: "starter-glyph", name: "Glyph Cluster", baseUrl: STARTER_BASE_URL, apiKey: "", model: "kilo/stealth/glyph-cluster", transport: "starter" },
  { id: "starter-particle", name: "Particle 1", baseUrl: STARTER_BASE_URL, apiKey: "", model: "openrouter/particle-ai/particle-1:free", transport: "starter" },
  { id: "starter-glm", name: "GLM 5.3 Flash", baseUrl: STARTER_BASE_URL, apiKey: "", model: "beatapi/glm-5.3-flash-free", transport: "starter" },
];

export const STARTER_MODEL_IDS = new Set(STARTER_MODELS.map((model) => model.model));
