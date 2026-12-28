export interface RgbColor {
  r: number;
  g: number;
  b: number;
}

export interface ContrastAuditResult {
  ratio: number;
  formattedRatio: string;
  grade: "AAA" | "AA" | "FAIL";
  passes: boolean;
  threshold: number;
}

export function hexToRgb(hex: string): RgbColor {
  const clean = hex.trim().replace(/^#/, "");
  const expanded =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean;
  if (!/^[0-9a-fA-F]{6}$/.test(expanded)) {
    throw new Error(`Invalid hex color: "${hex}"`);
  }
  return {
    r: parseInt(expanded.slice(0, 2), 16),
    g: parseInt(expanded.slice(2, 4), 16),
    b: parseInt(expanded.slice(4, 6), 16),
  };
}

export function relativeLuminance({ r, g, b }: RgbColor): number {
  const toLinear = (channel: number) => {
    const s = channel / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

export function contrastRatio(fgHex: string, bgHex: string): number {
  const l1 = relativeLuminance(hexToRgb(fgHex));
  const l2 = relativeLuminance(hexToRgb(bgHex));
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

export function evaluateWcag(fgHex: string, bgHex: string, isLargeText = false): ContrastAuditResult {
  const ratio = contrastRatio(fgHex, bgHex);
  const threshold = isLargeText ? 3.0 : 4.5;
  const aaaThreshold = isLargeText ? 4.5 : 7.0;
  const grade: "AAA" | "AA" | "FAIL" =
    ratio >= aaaThreshold ? "AAA" : ratio >= threshold ? "AA" : "FAIL";
  return {
    ratio,
    formattedRatio: `${ratio.toFixed(1)}:1`,
    grade,
    passes: ratio >= threshold,
    threshold,
  };
}
