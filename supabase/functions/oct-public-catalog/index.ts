import { getSupplierRows, getSupplierVariants } from "../_shared/ss-activewear.ts";
import { printKind } from "../_shared/custom-quote.ts";

const origins = new Set(["https://orlandocustomtees.com", "https://www.orlandocustomtees.com"]);
const brandAliases = new Map(Object.entries({
  gildan: "gildan",
  nextlevel: "next-level",
  nextlevelapparel: "next-level",
  bellacanvas: "bella-canvas",
  team365: "team-365",
  core365: "core-365",
  flexfit: "flexfit",
  yupoong: "yupoong",
  ypclassics: "yupoong",
  yupoongclassics: "yupoong",
  valucap: "valucap",
  newera: "new-era",
}));
const fields = "StyleID,BrandName,StyleName,Title,BaseCategory,StyleImage,BrandImage";
const catalogLifetime = 6 * 60 * 60 * 1000;
type Style = { id:number; brand:string; model:string; title:string; category:string; image:string };
type SupplierStyle = { styleID?:number; brandName?:string; styleName?:string; title?:string; baseCategory?:string; styleImage?:string; brandImage?:string };
let cached: { expires:number; styles:Style[]; logos:Record<string,string> } | null = null;
let pending: Promise<void> | null = null;
const variantLifetime = 10 * 60 * 1000;
type Color = {
  code: string; name: string; sizes: string[]; frontImage: string; backImage: string;
  directSideImage: string; sideImage: string; onModelSideImage: string;
};
const variantsByStyle = new Map<number, { expires: number; colors: Color[] }>();
const pendingVariants = new Map<number, Promise<Color[]>>();

const clean = (value:unknown, length:number) => typeof value === "string" ? value.trim().slice(0,length) : "";
function normalize(row:SupplierStyle): Style | null {
  const brand = brandAliases.get(clean(row.brandName, 80).toLowerCase().replace(/[^a-z0-9]/g,""));
  const id = Number(row.styleID);
  const model = clean(row.styleName, 40);
  const title = clean(row.title, 160);
  const category = clean(row.baseCategory, 80);
  if (!brand || !Number.isSafeInteger(id) || id < 1 || !model || !title) return null;
  const asset = clean(row.styleImage, 160).replace(/^\//, "");
  const image = /^Images\/Style\/[A-Za-z0-9_.-]+\.(?:jpe?g|png|webp)$/i.test(asset)
    ? "https://www.ssactivewear.com/" + asset : "";
  return {id, brand, model, title, category, image};
}

async function refresh() {
  const rows = await getSupplierRows<SupplierStyle>("styles", { fields });
  const unique = new Map<number,Style>();
  const logos: Record<string,string> = {};
  for (const row of rows) {
    if (!row || typeof row !== "object") continue;
    const style = normalize(row);
    if (!style) continue;
    unique.set(style.id, style);
    const logo = clean(row.brandImage,160).replace(/^\//, "");
    if (!logos[style.brand] && /^Images\/Brand\/[A-Za-z0-9_.-]+\.(?:jpe?g|png|webp)$/i.test(logo)) {
      logos[style.brand] = "https://www.ssactivewear.com/" + logo;
    }
  }
  const styles = [...unique.values()].sort((a,b) => a.brand.localeCompare(b.brand) ||
    a.model.localeCompare(b.model, "en", { numeric:true }));
  if (!styles.length) throw Error("Supplier returned an empty catalog");
  cached = { expires:Date.now()+catalogLifetime, styles, logos };
}

async function getAvailableColors(styleId: number): Promise<Color[]> {
  const previous = variantsByStyle.get(styleId);
  if (previous && previous.expires > Date.now()) return previous.colors;
  const requested = pendingVariants.get(styleId);
  if (requested) return requested;
  if (pendingVariants.size >= 8) throw new Error("Catalog temporarily busy");

  const load = getSupplierVariants(styleId).then(variants => {
    const byColor = new Map<string, Color>();
    for (const variant of variants) {
      if (!variant.stock) continue;
      const { colorCode: code, colorName: name, frontImage, backImage, directSideImage, sideImage, onModelSideImage } = variant;
      const color = byColor.get(code) ?? { code, name, sizes: [], frontImage, backImage, directSideImage, sideImage, onModelSideImage };
      color.sizes.push(variant.size);
      color.frontImage ||= frontImage;
      color.backImage ||= backImage;
      color.directSideImage ||= directSideImage;
      color.sideImage ||= sideImage;
      color.onModelSideImage ||= onModelSideImage;
      byColor.set(code, color);
    }
    const colors = [...byColor.values()];
    variantsByStyle.delete(styleId);
    const oldest = variantsByStyle.keys().next().value;
    if (variantsByStyle.size >= 64 && oldest !== undefined) variantsByStyle.delete(oldest);
    variantsByStyle.set(styleId, { expires: Date.now() + variantLifetime, colors });
    return colors;
  }).finally(() => pendingVariants.delete(styleId));
  pendingVariants.set(styleId, load);
  return load;
}

Deno.serve(async (request:Request) => {
  const origin = request.headers.get("origin");
  const headers: Record<string,string> = { "Content-Type":"application/json", "Vary":"Origin" };
  if (origin && !origins.has(origin)) return new Response(null, { status:403, headers });
  if (origin) headers["Access-Control-Allow-Origin"] = origin;
  if (request.method === "OPTIONS") {
    headers["Access-Control-Allow-Methods"] = "GET, OPTIONS";
    return new Response(null, { status:204, headers });
  }
  if (request.method !== "GET") return new Response(null, { status:405, headers:{...headers,Allow:"GET, OPTIONS"} });
  try {
    const requestedStyle = new URL(request.url).searchParams.get("style");
    if (requestedStyle !== null && !/^[1-9]\d{0,8}$/.test(requestedStyle)) {
      return Response.json({ error: "Invalid model" }, { status: 400, headers });
    }
    if (!cached || cached.expires <= Date.now()) {
      pending ??= refresh().finally(() => { pending = null; });
      try { await pending; } catch (failure) { if (!cached) throw failure; }
    }
    if (requestedStyle !== null) {
      const style = cached!.styles.find(style => style.id === Number(requestedStyle));
      if (!style) return Response.json({ error: "Model unavailable" }, { status: 404, headers });
      const colors = await getAvailableColors(style.id);
      headers["Cache-Control"] = "public, max-age=60";
      return Response.json({ style: { ...style, printKind: printKind(style) }, colors }, { headers });
    }
    headers["Cache-Control"] = "public, max-age=900, stale-while-revalidate=3600";
    return Response.json({ styles:cached!.styles, logos:cached!.logos }, { headers });
  } catch {
    return Response.json({ error:"Catalog temporarily unavailable" }, { status:503, headers });
  }
});
