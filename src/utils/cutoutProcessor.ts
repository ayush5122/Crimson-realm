// Edge-aware BFS flood-fill chroma remover for solid-indigo generated anime standee portraits.
// Strips only the connected exterior backdrop so dark outfits inside the silhouette stay 100% intact.

const processedCache = new Map<string, string>();
const inFlight = new Map<string, Promise<string>>();

export function getTransparentCutoutUrl(src: string): Promise<string> {
  if (processedCache.has(src)) {
    return Promise.resolve(processedCache.get(src)!);
  }
  if (inFlight.has(src)) {
    return inFlight.get(src)!;
  }

  const job = new Promise<string>((resolve) => {
    if (typeof window === 'undefined' || typeof document === 'undefined') {
      resolve(src);
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const maxDim = 760;
        const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
        const w = Math.max(1, Math.round((img.naturalWidth || 512) * scale));
        const h = Math.max(1, Math.round((img.naturalHeight || 680) * scale));

        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) {
          resolve(src);
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        const imgData = ctx.getImageData(0, 0, w, h);
        const data = imgData.data;

        // Sample average background RGB from top corners
        const samples = [
          0,
          (w - 1) * 4,
          (Math.min(10, h - 1) * w + 4) * 4,
          (Math.min(10, h - 1) * w + Math.max(0, w - 5)) * 4
        ];
        let bgR = 0;
        let bgG = 0;
        let bgB = 0;
        for (const offset of samples) {
          bgR += data[offset];
          bgG += data[offset + 1];
          bgB += data[offset + 2];
        }
        bgR /= samples.length;
        bgG /= samples.length;
        bgB /= samples.length;

        const total = w * h;
        const visited = new Uint8Array(total);
        const queue = new Int32Array(total);
        let head = 0;
        let tail = 0;

        const hardThresh = 26;
        const softThresh = 46;

        const distAt = (idx: number) => {
          const p = idx * 4;
          const dr = data[p] - bgR;
          const dg = data[p + 1] - bgG;
          const db = data[p + 2] - bgB;
          return Math.sqrt(dr * dr + dg * dg + db * db);
        };

        const enqueueIfBg = (x: number, y: number) => {
          const idx = y * w + x;
          if (visited[idx]) return;
          if (distAt(idx) <= softThresh) {
            visited[idx] = 1;
            queue[tail++] = idx;
          }
        };

        // Seed flood fill from top, left, and right edges only so dark footwear/hem at the bottom stays solid
        for (let x = 0; x < w; x++) {
          enqueueIfBg(x, 0);
        }
        for (let y = 0; y < h; y++) {
          enqueueIfBg(0, y);
          enqueueIfBg(w - 1, y);
        }

        while (head < tail) {
          const idx = queue[head++];
          const d = distAt(idx);
          const p = idx * 4;
          if (d <= hardThresh) {
            data[p + 3] = 0;
          } else {
            const alphaRatio = (d - hardThresh) / (softThresh - hardThresh);
            data[p + 3] = Math.round(data[p + 3] * Math.max(0, Math.min(1, alphaRatio)));
          }

          if (d <= hardThresh + 10) {
            const x = idx % w;
            const y = (idx - x) / w;
            if (x > 0) enqueueIfBg(x - 1, y);
            if (x < w - 1) enqueueIfBg(x + 1, y);
            if (y > 0) enqueueIfBg(x, y - 1);
            if (y < h - 1) enqueueIfBg(x, y + 1);
          }
        }

        ctx.putImageData(imgData, 0, 0);
        canvas.toBlob(
          (blob) => {
            if (!blob) {
              resolve(src);
              return;
            }
            const url = URL.createObjectURL(blob);
            processedCache.set(src, url);
            resolve(url);
          },
          'image/webp',
          0.92
        );
      } catch {
        resolve(src);
      }
    };
    img.onerror = () => resolve(src);
    img.src = src;
  });

  inFlight.set(src, job);
  return job;
}
