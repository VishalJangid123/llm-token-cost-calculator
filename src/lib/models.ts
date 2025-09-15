import { MODELARK_MODELS } from "./models-modelark";

export type VisionTokenPolicy = "none" | "tiles";

export type VisionTileSpec = {
  /** Pixels on each tile’s edge (e.g., 512 means 512×512 tiles). */
  tileSizePx: number;
  /** If provided, scale image down so the longer edge ≤ this many px before tiling. */
  longEdgeCapPx?: number;
  /** Tokens charged per tile after preprocessing. */
  tokensPerTile: number;
  /** Minimum tiles to charge (some vendors do at least 1 tile). */
  minTiles?: number;
};

export type ModelConfig = {
  id: string;
  vendor: string;
  name: string;
  contextWindow: number;      // tokens
  inputPer1MUSD: number;      // $ per 1,000,000 input tokens
  outputPer1MUSD: number;     // $ per 1,000,000 output tokens
  visionTokenPolicy: VisionTokenPolicy;
  visionTiles?: VisionTileSpec; // when policy = "tiles"
  notes?: string;
  encoder?: "cl100k_base" | "tiktoken_gpt2" | "none";
};

/**
 * NOTE: Placeholder values – update with your known model rules.
 * All token pricing is per 1,000,000 tokens.
 */
export const DEFAULT_MODELS: ModelConfig[] = [
  {
    id: "gpt-4o-mini",
    vendor: "OpenAI",
    name: "GPT-4o mini",
    contextWindow: 128_000,
    inputPer1MUSD: 0.2,    // $0.20 / 1M
    outputPer1MUSD: 0.8,   // $0.80 / 1M
    visionTokenPolicy: "tiles",
    visionTiles: {
      tileSizePx: 512,
      longEdgeCapPx: 2048,
      tokensPerTile: 85,   // placeholder — edit if you know the exact figure
      minTiles: 1,
    },
    encoder: "cl100k_base",
    notes: "Multimodal; image tokens computed by 512-tiles (placeholder).",
  },
  {
    id: "gpt-4o",
    vendor: "OpenAI",
    name: "GPT-4o",
    contextWindow: 128_000,
    inputPer1MUSD: 5,      // $5 / 1M
    outputPer1MUSD: 15,    // $15 / 1M
    visionTokenPolicy: "tiles",
    visionTiles: {
      tileSizePx: 512,
      longEdgeCapPx: 4096,
      tokensPerTile: 170,  // placeholder (assume more expensive per tile)
      minTiles: 1,
    },
    encoder: "cl100k_base",
    notes: "Vision via tiles (placeholder rules).",
  },
  {
    id: "claude-3-5-sonnet",
    vendor: "Anthropic",
    name: "Claude 3.5 Sonnet",
    contextWindow: 200_000,
    inputPer1MUSD: 3,
    outputPer1MUSD: 15,
    visionTokenPolicy: "tiles",
    visionTiles: {
      tileSizePx: 512,
      longEdgeCapPx: 2048,
      tokensPerTile: 120,  // placeholder
      minTiles: 1,
    },
    encoder: "cl100k_base",
    notes: "Edit tiles/tokens to match vendor docs.",
  },
  {
    id: "gemini-1_5-flash",
    vendor: "Google",
    name: "Gemini 1.5 Flash",
    contextWindow: 1_000_000,
    inputPer1MUSD: 0.2,
    outputPer1MUSD: 0.8,
    visionTokenPolicy: "tiles",
    visionTiles: {
      tileSizePx: 512,
      longEdgeCapPx: 2048,
      tokensPerTile: 90,   // placeholder
      minTiles: 1,
    },
    encoder: "none",
    notes: "Long context; placeholder image tiling.",
  },
  {
    id: "llama-3_1-70b",
    vendor: "Meta",
    name: "Llama 3.1 70B",
    contextWindow: 131_072,
    inputPer1MUSD: 0.8,
    outputPer1MUSD: 1.6,
    visionTokenPolicy: "none",
    encoder: "tiktoken_gpt2",
    notes: "Text-only here; no vision.",
  },
  ...MODELARK_MODELS,
];
