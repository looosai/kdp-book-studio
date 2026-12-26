import QRCode from "qrcode";

/**
 * Generates a crisp PNG data URL for any URL/text as a scannable vector-grade QR code.
 */
export async function generateQrCodeDataUrl(
  value: string,
  sizePx = 512
): Promise<string | null> {
  const clean = value.trim();
  if (!clean) return null;
  try {
    return await QRCode.toDataURL(clean, {
      width: sizePx,
      margin: 1,
      errorCorrectionLevel: "M",
      color: { dark: "#000000", light: "#ffffff" },
    });
  } catch {
    return null;
  }
}

// Official EAN-13 encoding tables
const L_CODE: Record<string, string> = {
  "0": "0001101", "1": "0011001", "2": "0010011", "3": "0111101", "4": "0100011",
  "5": "0110001", "6": "0101111", "7": "0111011", "8": "0110111", "9": "0001011",
};
const G_CODE: Record<string, string> = {
  "0": "0100111", "1": "0110011", "2": "0011011", "3": "0100001", "4": "0011101",
  "5": "0111001", "6": "0000101", "7": "0010001", "8": "0001001", "9": "0010111",
};
const R_CODE: Record<string, string> = {
  "0": "1110010", "1": "1100110", "2": "1101100", "3": "1000010", "4": "1011100",
  "5": "1001110", "6": "1010000", "7": "1000100", "8": "1001000", "9": "1110100",
};
const PARITY: Record<string, string> = {
  "0": "LLLLLL", "1": "LLGLGG", "2": "LLGGLG", "3": "LLGGGL", "4": "LGLLGG",
  "5": "LGGLLG", "6": "LGGGLL", "7": "LGLGLG", "8": "LGLGGL", "9": "LGGLGL",
};

export function normalizeIsbn13(input: string): string {
  return (input || "").replace(/[^0-9]/g, "");
}

export function validateIsbn13(input: string): { valid: boolean; digits: string; reason?: string } {
  const digits = normalizeIsbn13(input);
  if (digits.length !== 13) {
    return { valid: false, digits, reason: "ISBN-13 must contain exactly 13 digits." };
  }
  if (!digits.startsWith("978") && !digits.startsWith("979")) {
    return { valid: false, digits, reason: "Book ISBN-13 must start with 978 or 979." };
  }
  let sum = 0;
  for (let i = 0; i < 12; i += 1) {
    sum += Number(digits[i]) * (i % 2 === 0 ? 1 : 3);
  }
  const check = (10 - (sum % 10)) % 10;
  if (check !== Number(digits[12])) {
    return {
      valid: false,
      digits,
      reason: `Invalid check digit (expected ${check}, got ${digits[12]}).`,
    };
  }
  return { valid: true, digits };
}

export function encodeEan13Bits(digits: string): { bits: string; isGuard: boolean[] } | null {
  const res = validateIsbn13(digits);
  if (!res.valid) return null;
  const d = res.digits;
  const parity = PARITY[d[0]];
  let bits = "101"; // left guard
  const isGuard: boolean[] = [true, true, true];

  for (let i = 1; i <= 6; i += 1) {
    const code = parity[i - 1] === "L" ? L_CODE[d[i]] : G_CODE[d[i]];
    bits += code;
    for (let j = 0; j < 7; j += 1) isGuard.push(false);
  }

  bits += "01010"; // center guard
  for (let j = 0; j < 5; j += 1) isGuard.push(true);

  for (let i = 7; i <= 12; i += 1) {
    bits += R_CODE[d[i]];
    for (let j = 0; j < 7; j += 1) isGuard.push(false);
  }

  bits += "101"; // right guard
  isGuard.push(true, true, true);

  return { bits, isGuard };
}

export function formatIsbnDisplay(digits: string): string {
  const d = normalizeIsbn13(digits);
  if (d.length !== 13) return d;
  return `${d.slice(0, 3)}-${d.slice(3, 4)}-${d.slice(4, 9)}-${d.slice(9, 12)}-${d.slice(12)}`;
}

/**
 * Generates a high-DPI PNG data URL of a crisp EAN-13 ISBN barcode (for preview or PDF fallback).
 */
export function renderEan13CanvasDataUrl(isbn13: string): string | null {
  if (typeof document === "undefined") return null;
  const encoded = encodeEan13Bits(isbn13);
  if (!encoded) return null;
  const digits = normalizeIsbn13(isbn13);
  const moduleW = 5;
  const quietLeft = 40;
  const quietRight = 26;
  const w = quietLeft + encoded.bits.length * moduleW + quietRight;
  const h = 290;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, w, h);

  // Header text
  ctx.fillStyle = "#000000";
  ctx.font = "bold 22px monospace";
  ctx.textAlign = "center";
  ctx.fillText(`ISBN ${formatIsbnDisplay(digits)}`, w / 2, 34);

  const barTop = 50;
  const barH = 186;
  const guardExtra = 20;

  for (let i = 0; i < encoded.bits.length; i += 1) {
    if (encoded.bits[i] === "1") {
      ctx.fillStyle = "#000000";
      ctx.fillRect(
        quietLeft + i * moduleW,
        barTop,
        moduleW,
        encoded.isGuard[i] ? barH + guardExtra : barH
      );
    }
  }

  // Human-readable digits below
  ctx.font = "bold 28px monospace";
  ctx.textAlign = "left";
  ctx.fillText(digits[0], 10, barTop + barH + 34);
  ctx.textAlign = "center";
  ctx.fillText(digits.slice(1, 7), quietLeft + 24 * moduleW, barTop + barH + 34);
  ctx.fillText(digits.slice(7, 13), quietLeft + 71 * moduleW, barTop + barH + 34);

  return canvas.toDataURL("image/png");
}
