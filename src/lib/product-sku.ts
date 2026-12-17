export type ProductSkuInput = {
  category: string;
  brand: string;
  title: string;
  sequence: number;
};

function lettersOnly(value: string): string {
  return value.replace(/[^A-Za-z]/g, "").toUpperCase();
}

function codeFor(value: string, fallback: string): string {
  const letters = lettersOnly(value);
  return letters.length >= 3 ? letters.slice(0, 3) : fallback;
}

export function buildProductSku({ category, brand, title, sequence }: ProductSkuInput): string {
  const categoryCode = codeFor(category, "GEN");
  const brandCode = codeFor(brand, "BRD");
  const titleCode = codeFor(title, "PRD");
  const sequenceCode = String(Math.max(1, Math.trunc(sequence))).padStart(3, "0");
  return `${categoryCode}-${brandCode}-${titleCode}-${sequenceCode}`;
}
