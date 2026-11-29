import { supabaseAdmin } from "@/integrations/supabase/client.server";

/** Extrai o caminho do arquivo caso um link (assinado/público) tenha sido salvo. */
function toPath(value: string | null | undefined): string | null {
  if (!value) return null;
  if (!/^https?:\/\//i.test(value)) return value;
  const m = value.split("?")[0].match(/\/object\/(?:sign|public)\/product-images\/(.+)$/);
  return m ? decodeURIComponent(m[1]) : null;
}

/**
 * Das fotos pedidas, devolve só as que o site mostra publicamente:
 * fotos de produtos ativos, banners ativos e a mídia do topo da página inicial.
 */
export async function publicProductPaths(paths: string[]): Promise<Set<string>> {
  const ok = new Set<string>();
  const [imgs, slides, cfg] = await Promise.all([
    supabaseAdmin
      .from("imagens_produto")
      .select("storage_path, produtos!inner(ativo)")
      .in("storage_path", paths)
      .eq("produtos.ativo", true),
    supabaseAdmin.from("hero_slides").select("media_url").eq("ativo", true),
    supabaseAdmin.from("site_config").select("hero_media_url"),
  ]);
  for (const r of imgs.data ?? []) ok.add(r.storage_path);
  const pedidos = new Set(paths);
  for (const s of slides.data ?? []) {
    const p = toPath(s.media_url);
    if (p && pedidos.has(p)) ok.add(p);
  }
  for (const c of cfg.data ?? []) {
    const p = toPath(c.hero_media_url);
    if (p && pedidos.has(p)) ok.add(p);
  }
  return ok;
}

/** Fotos de atendentes ativos (as únicas mostradas aos clientes). */
export async function publicAtendentePaths(paths: string[]): Promise<Set<string>> {
  const { data } = await supabaseAdmin
    .from("atendentes")
    .select("foto_path")
    .eq("ativo", true)
    .in("foto_path", paths);
  return new Set((data ?? []).map((r) => r.foto_path).filter((p): p is string => !!p));
}

export async function signPaths(
  bucket: string,
  paths: string[],
  ttl: number,
  transform?: { width?: number; quality?: number; resize: "contain" },
): Promise<Record<string, string>> {
  const out: Record<string, string> = {};
  await Promise.all(
    paths.map(async (p) => {
      try {
        const { data } = await supabaseAdmin.storage
          .from(bucket)
          .createSignedUrl(p, ttl, transform ? { transform } : undefined);
        if (data?.signedUrl) out[p] = data.signedUrl;
      } catch {
        /* ignora imagem individual */
      }
    }),
  );
  return out;
}
