"use client";

import { useRef } from "react";
import { loadImageFromFile, type LoadedImage } from "@/lib/tokenize";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";

export default function ImagePicker({
  onAdd, images, onClear,
}: {
  images: LoadedImage[];
  onAdd: (img: LoadedImage) => void;
  onClear: () => void;
}) {
  const ref = useRef<HTMLInputElement | null>(null);
  async function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    for (const f of files) {
      const img = await loadImageFromFile(f);
      onAdd(img);
    }
    e.currentTarget.value = "";
  }
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-3">
        <Button variant="secondary" onClick={() => ref.current?.click()}>Add image</Button>
        <input ref={ref} type="file" accept="image/*" multiple className="hidden" onChange={handleChange} />
        <Button variant="ghost" onClick={onClear}>Clear</Button>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {images.map((img, i) => (
          <figure key={i} className="border rounded p-2">
            <img src={img.src} alt={`upload-${i}`} className="w-full h-28 object-cover rounded" />
            <figcaption className="text-xs mt-1">
              <Label>MP:</Label> {img.megapixels} • {img.width}×{img.height}
            </figcaption>
          </figure>
        ))}
      </div>
    </div>
  );
}
