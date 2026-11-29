import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { publicAtendentePaths, publicProductPaths, signPaths } from "./image-urls.server";

export const SIGNED_TTL = 60 * 60 * 24 * 7; // 7 dias

const schema = z.object({
  paths: z.array(z.string().min(1).max(500)).min(1).max(60),
  width: z.number().int().min(16).max(2000).optional(),
  quality: z.number().int().min(20).max(100).optional(),
});

type Entry = { url: string; expires: number };
const memo = new Map<string, Entry>();

function keyOf(path: string, width?: number, quality?: number) {
  return `${path}|${width ?? 0}|${quality ?? 0}`;
}

/**
 * Gera links temporários para fotos da vitrine. Só assina fotos que o site
 * mostra publicamente; as demais a equipe acessa pelo próprio login.
 */
export const signImagesFn = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => schema.parse(d))
  .handler(async ({ data }) => {
    const out: Record<string, string> = {};
    const now = Date.now();
    const missing: string[] = [];
    for (const p of [...new Set(data.paths)]) {
      const hit = memo.get(keyOf(p, data.width, data.quality));
      if (hit && hit.expires > now) out[p] = hit.url;
      else missing.push(p);
    }
    if (missing.length === 0) return out;

    const allowed = [...(await publicProductPaths(missing))];
    if (allowed.length === 0) return out;

    const transform =
      data.width || data.quality
        ? { width: data.width, quality: data.quality ?? 72, resize: "contain" as const }
        : undefined;

    const signed = await signPaths("product-images", allowed, SIGNED_TTL, transform);
    for (const [p, url] of Object.entries(signed)) {
      out[p] = url;
      memo.set(keyOf(p, data.width, data.quality), {
        url,
        expires: now + (SIGNED_TTL - 60 * 60 * 12) * 1000,
      });
    }
    return out;
  });

/** Links temporários das fotos dos atendentes ativos. */
export const signAtendenteFotosFn = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) =>
    z.object({ paths: z.array(z.string().min(1).max(500)).min(1).max(50) }).parse(d),
  )
  .handler(async ({ data }) => {
    const allowed = [...(await publicAtendentePaths([...new Set(data.paths)]))];
    if (allowed.length === 0) return {} as Record<string, string>;
    return signPaths("atendentes-v1-private", allowed, 60 * 60);
  });
