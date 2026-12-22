// Commas are allowed only as thousands separators, so '12,50' is rejected.
const GHS_INPUT_PATTERN = /^(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d{1,2})?$/;

/**
 * Formats an integer pesewa amount into a GHS currency string (e.g. "GHS 1,250.50").
 */
export function formatGhs(pesewas: number): string {
  if (!Number.isSafeInteger(pesewas)) {
    throw new RangeError(`Expected safe integer pesewas, received ${pesewas}`);
  }

  const sign = pesewas < 0 ? '-' : '';
  const abs = Math.abs(pesewas);
  const whole = Math.floor(abs / 100);
  const frac = String(abs % 100).padStart(2, '0');
  const formattedWhole = whole.toLocaleString('en-US');

  return `${sign}GHS ${formattedWhole}.${frac}`;
}

/**
 * Parses a positive GHS decimal string (e.g. "1,250.50") into integer pesewas.
 * Returns null for empty, negative, non-numeric, or >2 decimal inputs.
 */
export function parseGhsToPesewas(input: string): number | null {
  const trimmed = input.trim();
  if (!GHS_INPUT_PATTERN.test(trimmed)) {
    return null;
  }
  const cleaned = trimmed.replaceAll(',', '');

  const [wholePart, fracPart = ''] = cleaned.split('.');
  const pesewas = Number(wholePart) * 100 + Number(fracPart.padEnd(2, '0'));

  return Number.isSafeInteger(pesewas) ? pesewas : null;
}
