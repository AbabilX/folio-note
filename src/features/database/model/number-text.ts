const DIGIT_ZEROS = [0x0660, 0x06f0, 0x0966, 0x09e6, 0xff10];
const MOST_WHOLE_DIGITS = 15;
const MOST_DECIMALS = 10;
const WITH_THOUSANDS = /^-?\d{1,3}(,\d{2,3})*,\d{3}(\.\d*)?$/;

function toAsciiDigits(text: string): string {
  return text.replace(/\p{Nd}/gu, (digit) => {
    const code = digit.codePointAt(0) ?? 0;
    const zero = DIGIT_ZEROS.find((start) => code >= start && code < start + 10);
    return zero === undefined ? digit : String(code - zero);
  });
}

export function toPlainNumber(typed: string): string | null | undefined {
  const text = toAsciiDigits(typed.trim())
    .replace(/^\u2212/, "-")
    .replace(/^\+/, "")
    .replace(/^(-?)\p{Sc}\s*/u, "$1");
  if (!text) return null;

  const plain = WITH_THOUSANDS.test(text) ? text.replace(/,/g, "") : text;
  const parts = /^(-?)(\d*)(?:\.(\d*))?$/.exec(plain);
  if (!parts || (!parts[2] && !parts[3])) return undefined;

  const whole = parts[2].replace(/^0+/, "") || "0";
  const decimals = (parts[3] ?? "").replace(/0+$/, "");
  if (whole.length > MOST_WHOLE_DIGITS || decimals.length > MOST_DECIMALS) return undefined;

  const number = decimals ? `${whole}.${decimals}` : whole;
  return number === "0" ? number : `${parts[1]}${number}`;
}
