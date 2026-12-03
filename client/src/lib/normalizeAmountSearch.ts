/** Mirrors server SearchHelper; the API normalizes Arabic digits for amounts and dates. */
export function normalizeAmountDigits(input: string): string {
  return input.replace(/[\u0660-\u0669\u06F0-\u06F9]/g, (ch) => {
    const code = ch.charCodeAt(0);
    const base = code >= 0x06f0 ? 0x06f0 : 0x0660;
    return String(code - base);
  });
}

export function stripMoneyFormatting(input: string): string {
  return normalizeAmountDigits(input)
    .replace(/\u066C/g, '')
    .replace(/[\u200E\u200F\u202A-\u202E]/g, '')
    .trim();
}

export function stripDateFormatting(input: string): string {
  return normalizeAmountDigits(input)
    .replace(/[\u200E\u200F\u202A-\u202E]/g, '')
    .trim();
}