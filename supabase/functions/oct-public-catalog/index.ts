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
  const account = Deno.env.get("SS_ACCOUNT_NUMBER") || Deno.env.get("SSACTIVEWEAR_ACCOUNT_NUMBER") || Deno.env.get("SS_ACCOUNT");
  const key = Deno.env.get("SS_API_KEY") || Deno.env.get("SSACTIVEWEAR_API_KEY");
  if (!account || !key) throw Error("Supplier catalog is unavailable");
  const url = new URL("https://api.ssactivewear.com/v2/styles/");
  url.searchParams.set("fields", fields);
  const response = await fetch(url, {
    headers: { accept:"application/json", authorization:"Basic " + btoa(account + ":" + key) },
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw Error("Supplier catalog is unavailable");
  const rows = await response.json();
  if (!Array.isArray(rows)) throw Error("Supplier returned an invalid catalog");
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
    if (!cached || cached.expires <= Date.now()) {
      pending ??= refresh().finally(() => { pending = null; });
      try { await pending; } catch (failure) { if (!cached) throw failure; }
    }
    headers["Cache-Control"] = "public, max-age=900, stale-while-revalidate=3600";
    return Response.json({ styles:cached!.styles, logos:cached!.logos }, { headers });
  } catch {
    return Response.json({ error:"Catalog temporarily unavailable" }, { status:503, headers });
  }
});
