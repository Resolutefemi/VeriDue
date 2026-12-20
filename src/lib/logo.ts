import sharp from "sharp";

/**
 * Extracts and normalizes a school/faculty/department logo:
 * - Auto-orients from EXIF metadata
 * - Trims uniform background/paper whitespace around the crest
 * - Removes near-white background pixels into clean transparency
 * - Fits into a crisp 512x512 transparent PNG
 */
export async function extractAndNormalizeLogo(input: Buffer): Promise<Buffer> {
  const base = await sharp(input)
    .rotate()
    .ensureAlpha()
    .trim({ threshold: 22 })
    .toBuffer();

  const { data, info } = await sharp(base)
    .resize(460, 460, { fit: "inside", withoutEnlargement: false })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  // Soft white-background knock-out (keeps dark & colored emblem ink sharp)
  const out = Buffer.from(data);
  for (let i = 0; i < out.length; i += info.channels) {
    const r = out[i];
    const g = out[i + 1];
    const b = out[i + 2];
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    const maxDiff = Math.max(Math.abs(r - g), Math.abs(g - b), Math.abs(r - b));
    if (lum > 240 && maxDiff < 18) {
      out[i + 3] = 0;
    } else if (lum > 224 && maxDiff < 14) {
      out[i + 3] = Math.round(((240 - lum) / 16) * out[i + 3]);
    }
  }

  return sharp(out, {
    raw: {
      width: info.width,
      height: info.height,
      channels: info.channels,
    },
  })
    .resize(512, 512, {
      fit: "contain",
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    })
    .png({ compressionLevel: 9 })
    .toBuffer();
}
