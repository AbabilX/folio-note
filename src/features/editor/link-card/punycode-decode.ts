const BASE = 36;
const T_MIN = 1;
const T_MAX = 26;
const SKEW = 38;
const DAMP = 700;
const INITIAL_BIAS = 72;
const INITIAL_CODE_POINT = 128;
const MAX_CODE_POINT = 0x10ffff;

function digitValue(character: string): number {
  const code = character.charCodeAt(0);
  if (code >= 48 && code <= 57) return code - 22;
  if (code >= 65 && code <= 90) return code - 65;
  if (code >= 97 && code <= 122) return code - 97;
  return BASE;
}

function adaptBias(delta: number, pointCount: number, firstTime: boolean): number {
  let scaled = firstTime ? Math.floor(delta / DAMP) : delta >> 1;
  scaled += Math.floor(scaled / pointCount);
  let k = 0;
  while (scaled > ((BASE - T_MIN) * T_MAX) >> 1) {
    scaled = Math.floor(scaled / (BASE - T_MIN));
    k += BASE;
  }
  return k + Math.floor(((BASE - T_MIN + 1) * scaled) / (scaled + SKEW));
}

function decodePunycode(input: string): string | null {
  const lastDash = input.lastIndexOf("-");
  const output = Array.from(lastDash > 0 ? input.slice(0, lastDash) : "", (character) => character.codePointAt(0) ?? 0);
  let codePoint = INITIAL_CODE_POINT;
  let bias = INITIAL_BIAS;
  let index = 0;
  let cursor = lastDash > 0 ? lastDash + 1 : 0;
  while (cursor < input.length) {
    const oldIndex = index;
    let weight = 1;
    for (let k = BASE; ; k += BASE) {
      if (cursor >= input.length) return null;
      const digit = digitValue(input[cursor++]);
      if (digit >= BASE) return null;
      index += digit * weight;
      const threshold = k <= bias ? T_MIN : k >= bias + T_MAX ? T_MAX : k - bias;
      if (digit < threshold) break;
      weight *= BASE - threshold;
    }
    bias = adaptBias(index - oldIndex, output.length + 1, oldIndex === 0);
    codePoint += Math.floor(index / (output.length + 1));
    index %= output.length + 1;
    if (codePoint > MAX_CODE_POINT) return null;
    output.splice(index, 0, codePoint);
    index++;
  }
  return String.fromCodePoint(...output);
}

function decodeLabel(label: string): string {
  if (!label.toLowerCase().startsWith("xn--")) return label;
  return decodePunycode(label.slice(4)) ?? label;
}

export function decodeHostname(hostname: string): string {
  return hostname.split(".").map(decodeLabel).join(".");
}
