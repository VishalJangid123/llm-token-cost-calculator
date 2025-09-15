export function roughTokenEstimate(text: string): number {
  if (!text?.trim()) return 0;
  const words = text.trim().split(/\s+/g);
  const est = Math.max(1, Math.round(words.join(" ").length / 4));
  return est;
}

// If you don't want to install @dqbd/tiktoken, keep this fallback.
export async function preciseTokenCount(text: string): Promise<number> {
  return roughTokenEstimate(text);
}

export type LoadedImage = {
  src: string;
  width: number;
  height: number;
  megapixels: number;
};

export function loadImageFromFile(file: File): Promise<LoadedImage> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(reader.error);
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const mp = Math.round((img.width * img.height) / 1_000_000 * 100) / 100;
        resolve({ src: String(reader.result), width: img.width, height: img.height, megapixels: mp });
      };
      img.onerror = reject;
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
