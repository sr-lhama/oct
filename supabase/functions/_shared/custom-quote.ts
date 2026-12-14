export type PrintSide = "front" | "back" | "left-sleeve" | "right-sleeve";
type Kind = "shirt" | "polo" | "sweatshirt" | "cap";
export type Print = { side: PrintSide; width: number; height: number; x: number; y: number };
export type Selection = {
  styleId: number;
  colorCode: string;
  items: { size: string; qty: number }[];
  prints: Print[];
};

const brands = new Set(["gildan", "next-level", "bella-canvas", "team-365", "core-365", "flexfit", "yupoong", "valucap"]);
const sides = new Set<PrintSide>(["front", "back", "left-sleeve", "right-sleeve"]);

export function printKind(style: { brand: string; category: string; title: string }): Kind | null {
  if (!brands.has(style.brand)) return null;
  if (/^T-Shirts(?:$| - )/.test(style.category)) return "shirt";
  if (/^Fleece - (?:Premium|Core) - (?:Hood|Crew)$/.test(style.category)) return "sweatshirt";
  if (style.category === "Polos") return "polo";
  if (style.category === "Headwear" && !/\b(?:beanie|visor|bucket)\b/i.test(style.title)) return "cap";
  return null;
}

export function printableSide(kind: Kind, side: PrintSide) {
  return side === "front" || side === "back" || kind === "shirt" || kind === "sweatshirt";
}

export async function getQuoteStyle(base: string, styleId: number) {
  const url = new URL(base + "/functions/v1/oct-public-catalog");
  url.searchParams.set("style", String(styleId));
  const response = await fetch(url, { signal: AbortSignal.timeout(22000) });
  if (!response.ok) throw new Error(response.status === 404 ? "MANUAL_QUOTE" : "UNAVAILABLE");
  const { style, colors } = await response.json();
  const kind = style?.id === styleId ? printKind(style) : null;
  if (!kind || !Array.isArray(colors)) throw new Error("MANUAL_QUOTE");
  return { style, kind, colors };
}

export function supplierSelection(input: unknown): Omit<Selection, "prints"> {
  const body = input as Selection;
  if (!body || !Number.isSafeInteger(body.styleId) || body.styleId < 1 || body.styleId > 999999999 ||
    typeof body.colorCode !== "string" || !/^[a-z0-9_-]{1,24}$/i.test(body.colorCode) ||
    !Array.isArray(body.items) || body.items.length < 1 || body.items.length > 30) {
    throw new Error("INVALID_REQUEST");
  }
  const items = body.items.map(item => {
    if (!item || typeof item.size !== "string" || !/^[\p{L}\p{N} ./'"+-]{1,32}$/u.test(item.size) ||
      !Number.isInteger(item.qty) || item.qty < 1 || item.qty > 500) throw new Error("INVALID_REQUEST");
    return { size: item.size, qty: item.qty };
  });
  const total = items.reduce((quantity, item) => quantity + item.qty, 0);
  if (total < 12 || total > 500) throw new Error("QUANTITY");
  if (new Set(items.map(item => item.size)).size !== items.length) throw new Error("INVALID_REQUEST");
  return { styleId: body.styleId, colorCode: body.colorCode, items };
}
 
export function customSelection(input: unknown): Selection {
  const selection = supplierSelection(input);
  const body = input as Selection;
  if (!Array.isArray(body.prints) || body.prints.length < 1 || body.prints.length > 4) throw new Error("INVALID_REQUEST");
  const prints = body.prints.map(print => {
    if (!print || !sides.has(print.side) ||
      ![print.width, print.height].every(value => Number.isFinite(value) && value >= .25 && value <= 22) ||
      ![print.x, print.y].every(value => Number.isFinite(value) && value >= 0 && value <= 1)) {
      throw new Error("INVALID_REQUEST");
    }
    const { side, width, height, x, y } = print;
    return { side, width, height, x, y };
  });
  return { ...selection, prints };
}
