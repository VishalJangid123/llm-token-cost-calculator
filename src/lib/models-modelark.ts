// models-modelark.ts
import type { ModelConfig } from "./models";

/**
 * BytePlus ModelArk models — from the public Model List.
 * Pricing per 1M tokens is only publicly given for Skylark (product page).
 * For all other models, set to 0 and add a NOTE so Finance knows to fill from the console/contract.
 * Source: ModelArk "Model List" + product page pricing.
 */
export const MODELARK_MODELS: ModelConfig[] = [
  // --- Deep Thinking / Text ---
  {
    id: "deepseek-v3.1",
    vendor: "BytePlus ModelArk",
    name: "DeepSeek V3.1",
    contextWindow: 128_000, // Context Length
    inputPer1MUSD: 0.56,       // TODO: fill from BytePlus console/contract
    outputPer1MUSD: 1.68,      // TODO: fill from BytePlus console/contract
    visionTokenPolicy: "none",
    encoder: "cl100k_base",
    notes: "Text/Function Calling. Public docs list context/rate limits, not public token pricing. Fill internally.",
  },
  {
    id: "deepseek-v3",
    vendor: "BytePlus ModelArk",
    name: "DeepSeek V3",
    contextWindow: 128_000,
    inputPer1MUSD: 1.14, outputPer1MUSD: 4.56,
    visionTokenPolicy: "none",
    encoder: "cl100k_base",
    notes: "General task. Pricing not on public docs; use your contract numbers.",
  },
  {
    id: "deepseek-r1",
    vendor: "BytePlus ModelArk",
    name: "DeepSeek R1 (reasoning)",
    contextWindow: 128_000,
    inputPer1MUSD: 1.35, outputPer1MUSD: 5.40,
    visionTokenPolicy: "none",
    encoder: "cl100k_base",
    notes: "Reasoning model. Public page shows capabilities/limits; pricing not public.",
  },
  {
    id: "gpt-oss-120b",
    vendor: "BytePlus ModelArk",
    name: "GPT-OSS-120B",
    contextWindow: 128_000,
    inputPer1MUSD: 0.1, outputPer1MUSD: 0.5,
    visionTokenPolicy: "none",
    encoder: "cl100k_base",
    notes: "Deep thinking/text. Pricing not public.",
  },
  {
    id: "kimi-k2",
    vendor: "BytePlus ModelArk",
    name: "Kimi K2",
    contextWindow: 128_000,
    inputPer1MUSD: 0.60, outputPer1MUSD: 2.50,
    visionTokenPolicy: "none",
    encoder: "cl100k_base",
    notes: "Text/Function Calling. Pricing not public.",
  },

  // --- ByteDance Seed 1.6 family (multimodal) ---
  {
    id: "seed-1-6",
    vendor: "BytePlus ModelArk",
    name: "ByteDance Seed 1.6",
    contextWindow: 256_000,
    inputPer1MUSD: 0.25, outputPer1MUSD: 2.00,
    visionTokenPolicy: "none", // Docs describe fixed tokens per image, not tiles
    encoder: "cl100k_base",
    notes: "Multimodal (Image/Video understanding). ModelArk docs: images converted to fixed tokens per image; add manually until app supports per-image billing.",
  },
  {
    id: "seed-1-6-flash",
    vendor: "BytePlus ModelArk",
    name: "ByteDance Seed 1.6 Flash",
    contextWindow: 256_000,
    inputPer1MUSD: 0.075, outputPer1MUSD: 0.30,
    visionTokenPolicy: "none",
    encoder: "cl100k_base",
    notes: "Multimodal (faster variant). Same per-image token rule; set in scenario notes or extend pricing code.",
  },

  // --- Skylark family (BytePlus published pricing) ---
  {
    id: "skylark-pro",
    vendor: "BytePlus ModelArk",
    name: "Skylark-pro",
    contextWindow: 128_000,
    inputPer1MUSD: 0.40,    // public price
    outputPer1MUSD: 1.60,   // public price
    visionTokenPolicy: "none",
    encoder: "cl100k_base",
    notes: "Long-text model. Pricing from ModelArk product page.",
  },
  {
    id: "skylark-lite",
    vendor: "BytePlus ModelArk",
    name: "Skylark-lite",
    contextWindow: 32_000,
    inputPer1MUSD: 0.10,    // public price
    outputPer1MUSD: 0.40,   // public price
    visionTokenPolicy: "none",
    encoder: "cl100k_base",
    notes: "Lightweight text model. Pricing from ModelArk product page.",
  },
  {
    id: "skylark-vision",
    vendor: "BytePlus ModelArk",
    name: "Skylark-vision",
    contextWindow: 128_000,
    inputPer1MUSD: 0.40, outputPer1MUSD: 1.60,
    visionTokenPolicy: "none", // Visual understanding, but billed per image (fixed tokens)
    encoder: "cl100k_base",
    notes: "Visual understanding. Treat images as fixed tokens per image per docs; update once you add a ‘perImage’ policy.",
  },
];
