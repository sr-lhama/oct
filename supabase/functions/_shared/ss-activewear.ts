export function supplierImage(path: unknown, kind: "Style" | "Color" | "Brand" | "ModelColor"): string {
  if (typeof path !== "string") return "";
  const relative = path.trim().replace(/^\//, "");
  const prefix = "Images/" + kind + "/";
  return relative.startsWith(prefix) && /^[a-z0-9_.-]+\.(?:jpe?g|png|webp)$/i.test(relative.slice(prefix.length))
    ? "https://cdn.ssactivewear.com/" + relative
    : "";
}

export async function getSupplierRows<T>(resource: "styles" | "products", query: Record<string, string>): Promise<T[]> {
  const account = Deno.env.get("SS_ACCOUNT_NUMBER") || Deno.env.get("SSACTIVEWEAR_ACCOUNT_NUMBER") || Deno.env.get("SS_ACCOUNT");
  const key = Deno.env.get("SS_API_KEY") || Deno.env.get("SSACTIVEWEAR_API_KEY");
  if (!account || !key) throw new Error("Supplier connection unavailable");

  const url = new URL("https://api.ssactivewear.com/v2/" + resource + "/");
  url.search = new URLSearchParams(query).toString();
  const response = await fetch(url, {
    headers: { accept: "application/json", authorization: "Basic " + btoa(account + ":" + key) },
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw new Error("Supplier request failed");
  const rows = await response.json();
  if (!Array.isArray(rows)) throw new Error("Invalid supplier response");
  return rows;
}

type Warehouse = { qty?: number; dropship?: boolean; fullCaseOnly?: boolean };
type SupplierProduct = {
  styleID: number;
  colorCode: string;
  colorName: string;
  sizeName: string;
  sizeOrder: string;
  colorFrontImage: string;
  colorBackImage: string;
  colorDirectSideImage?: string;
  colorSideImage?: string;
  colorOnModelSideImage?: string;
  customerPrice: number;
  piecePrice: number;
  qty: number;
  warehouses?: Warehouse[];
};

export type ProductVariant = {
  colorCode: string;
  colorName: string;
  size: string;
  sizeOrder: string;
  frontImage: string;
  backImage: string;
  directSideImage: string;
  sideImage: string;
  onModelSideImage: string;
  stock: number;
  cost: number;
};

function clean(value: unknown, length: number) {
  return typeof value === "string" && value.trim().length <= length ? value.trim() : "";
}

export async function getSupplierVariants(styleId: number): Promise<ProductVariant[]> {
  const rows = await getSupplierRows<SupplierProduct>("products", {
    styleid: String(styleId),
    fields: "styleID,colorCode,colorName,sizeName,sizeOrder,colorFrontImage,colorBackImage,colorDirectSideImage,colorSideImage,colorOnModelSideImage,customerPrice,piecePrice,qty,warehouses",
  });
  if (rows.length > 10000) throw new Error("Too many supplier variants");

  const variants = new Map<string, ProductVariant>();
  const ambiguous = new Set<string>();
  for (const row of rows) {
    if (!row || Number(row.styleID) !== styleId) continue;
    const colorCode = clean(row.colorCode, 24);
    const colorName = clean(row.colorName, 100);
    const size = clean(row.sizeName, 32);
    const stock = Number(row.qty);
    const cost = Math.max(Number(row.customerPrice) || 0, Number(row.piecePrice) || 0);
    if (!colorCode || !colorName || !size || !Number.isInteger(stock) || stock < 0 || !Number.isFinite(cost) || cost <= 0) continue;

    const variantKey = JSON.stringify([colorCode, size]);
    // An ambiguous color and size combination needs an exact SKU before it can be priced.
    if (variants.has(variantKey) || ambiguous.has(variantKey)) {
      variants.delete(variantKey);
      ambiguous.add(variantKey);
      continue;
    }
    const warehouses = Array.isArray(row.warehouses) ? row.warehouses : [];
    const stockEligible = warehouses.length
      ? Math.min(stock, warehouses.filter(w => w && !w.dropship && !w.fullCaseOnly)
          .reduce((total, warehouse) => total + Math.max(0, Number(warehouse.qty) || 0), 0))
      : stock;
    variants.set(variantKey, {
      colorCode, colorName, size, sizeOrder: clean(row.sizeOrder, 16),
      frontImage: supplierImage(row.colorFrontImage, "Color"),
      backImage: supplierImage(row.colorBackImage, "Color"),
      directSideImage: supplierImage(row.colorDirectSideImage, "Color"),
      sideImage: supplierImage(row.colorSideImage, "Color"),
      onModelSideImage: supplierImage(row.colorOnModelSideImage, "ModelColor"),
      stock: Math.floor(stockEligible), cost,
    });
  }
  return [...variants.values()].sort((a, b) =>
    a.colorName.localeCompare(b.colorName) ||
    a.sizeOrder.localeCompare(b.sizeOrder, "en", { numeric: true }) ||
    a.size.localeCompare(b.size, "en", { numeric: true })
  );
}
