const SCALE = 6;

function toScaled(value: string): bigint {
  const trimmed = value.trim();
  if (!/^-?\d+(\.\d+)?$/.test(trimmed)) {
    throw new Error(`Invalid number: ${value}`);
  }
  const negative = trimmed.startsWith("-");
  const [whole, fraction = ""] = trimmed.replace("-", "").split(".");
  const digits = `${whole}${fraction.padEnd(SCALE, "0").slice(0, SCALE)}`.replace(/^0+(?=\d)/, "");
  const scaled = BigInt(digits || "0");
  return negative ? -scaled : scaled;
}

function fromScaled(value: bigint): string {
  const negative = value < 0n;
  const digits = (negative ? -value : value).toString().padStart(SCALE + 1, "0");
  const whole = digits.slice(0, -SCALE);
  const fraction = digits.slice(-SCALE).replace(/0+$/, "");
  return `${negative ? "-" : ""}${whole}${fraction ? `.${fraction}` : ""}`;
}

export function addNumbers(left: string, right: string): string {
  return fromScaled(toScaled(left) + toScaled(right));
}

export function compareNumbers(left: string, right: string): number {
  const delta = toScaled(left) - toScaled(right);
  if (delta === 0n) return 0;
  return delta > 0n ? 1 : -1;
}

export function isPositive(value: string): boolean {
  return compareNumbers(value, "0") > 0;
}

export function isNegative(value: string): boolean {
  return compareNumbers(value, "0") < 0;
}

export function isZero(value: string): boolean {
  return compareNumbers(value, "0") === 0;
}

export function percentRatio(part: string, whole: string): number | null {
  if (!/^\d+(\.\d+)?$/.test(part) || !/^\d+(\.\d+)?$/.test(whole)) return null;
  const divisor = toScaled(whole);
  if (divisor <= 0n) return null;
  const tenths = (toScaled(part) * 1000n + divisor / 2n) / divisor;
  return Number(tenths) / 10;
}

export function floorDivide(numerator: string, denominator: string): number {
  const divisor = toScaled(denominator);
  if (divisor <= 0n) return 0;
  const quotient = toScaled(numerator) / divisor;
  if (quotient > BigInt(Number.MAX_SAFE_INTEGER)) return Number.MAX_SAFE_INTEGER;
  return Number(quotient);
}
