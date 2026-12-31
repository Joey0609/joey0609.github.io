import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import type { Launch, LaunchImage } from "../../src/features/orbit/launchData";

const maxBytes = 12 * 1024 * 1024;
const filename = (data: Buffer) => createHash("sha256").update(data).digest("hex") + ".webp";

export function photoSource(raw: string | null | undefined) {
  if (!raw || !URL.canParse(raw)) return;
  const url = new URL(raw);
  if (url.protocol !== "https:" || url.username || url.password || url.port) return;
  if (!/^thespacedevs-prod\.[a-z0-9]+\.(?:cdn\.)?digitaloceanspaces\.com$/.test(url.hostname) &&
      !/^(?:[a-z0-9-]+\.)*thespacedevs\.com$/.test(url.hostname)) return;
  url.hash = "";
  return url.href;
}

async function download(url: string, request: typeof fetch) {
  const response = await request(url, { signal: AbortSignal.timeout(12_000), redirect: "error" });
  if (!response.ok || !response.body || !/^image\/(jpeg|png|webp|avif)\b/i.test(response.headers.get("content-type") ?? "")) {
    throw new Error(`Invalid photo response (HTTP ${response.status})`);
  }
  const chunks: Uint8Array[] = [];
  let size = 0;
  const reader = response.body.getReader();
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > maxBytes) {
      await reader.cancel();
      throw new Error("Photo exceeds download limit");
    }
    chunks.push(value);
  }
  return sharp(Buffer.concat(chunks), { limitInputPixels: 48_000_000 }).rotate()
    .resize(960, 720, { fit: "inside", withoutEnlargement: true }).webp({ quality: 86 }).toBuffer();
}

// The previous feed doubles as the URL → content-addressed file index across builds.
export async function cachePhotos(dir: string, launches: Launch[], previous: Launch[], request = fetch) {
  const bySource = new Map<string, string>();
  const stored = new Map<string, Promise<void>>();
  for (const { image } of previous) {
    if (!image?.file) continue;
    if (!stored.has(image.file)) {
      const bytes = await readFile(path.join(dir, image.file)).catch(() => null);
      if (!bytes || filename(bytes) !== image.file) continue;
      stored.set(image.file, Promise.resolve());
    }
    bySource.set(image.source, image.file);
  }

  const byId = new Map<number, Promise<string | undefined>>();
  const pending = new Map<string, Promise<string | undefined>>();
  async function resolve(image: LaunchImage) {
    const cached = bySource.get(image.source);
    if (cached) return cached;
    try {
      const bytes = await download(image.source, request);
      const file = filename(bytes);
      if (!stored.has(file)) stored.set(file, writeFile(path.join(dir, file), bytes));
      await stored.get(file);
      return file;
    } catch (error) {
      console.warn(`Launch photo ${image.id} unavailable:`, error instanceof Error ? error.message : error);
    }
  }

  // Bound both simultaneous downloads and the memory needed for large photos.
  for (let i = 0; i < launches.length; i += 3) {
    await Promise.all(launches.slice(i, i + 3).map(async ({ image }) => {
      if (!image) return;
      const file = byId.get(image.id) ?? pending.get(image.source) ?? resolve(image);
      byId.set(image.id, file);
      pending.set(image.source, file);
      image.file = await file;
    }));
  }
}
