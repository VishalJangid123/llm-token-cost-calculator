import type { VisionTileSpec } from "./models";

export type ImageDims = { width: number; height: number };

/** Downscale an image so its long edge ≤ cap (if provided). */
export function applyLongEdgeCap(
  w: number,
  h: number,
  longEdgeCapPx?: number
): ImageDims {
  if (!longEdgeCapPx) return { width: w, height: h };
  const longEdge = Math.max(w, h);
  if (longEdge <= longEdgeCapPx) return { width: w, height: h };
  const scale = longEdgeCapPx / longEdge;
  return { width: Math.max(1, Math.floor(w * scale)), height: Math.max(1, Math.floor(h * scale)) };
}

/** Count how many tiles of tileSizePx × tileSizePx are needed. */
export function countTiles(
  w: number,
  h: number,
  tileSizePx: number
): number {
  const tilesX = Math.ceil(w / tileSizePx);
  const tilesY = Math.ceil(h / tileSizePx);
  return tilesX * tilesY;
}

export function imageTokensFromTiles(
  dims: ImageDims,
  spec: VisionTileSpec
): { tiles: number; tokens: number; outDims: ImageDims } {
  const out = applyLongEdgeCap(dims.width, dims.height, spec.longEdgeCapPx);
  const tiles = Math.max(spec.minTiles ?? 0, countTiles(out.width, out.height, spec.tileSizePx));
  const tokens = tiles * spec.tokensPerTile;
  return { tiles, tokens, outDims: out };
}

/** Sum tokens & tiles for many images with the same spec. */
export function sumImageTokens(
  images: ImageDims[],
  spec: VisionTileSpec
) {
  return images.reduce(
    (acc, img) => {
      const { tiles, tokens } = imageTokensFromTiles(img, spec);
      acc.tiles += tiles;
      acc.tokens += tokens;
      return acc;
    },
    { tiles: 0, tokens: 0 }
  );
}
