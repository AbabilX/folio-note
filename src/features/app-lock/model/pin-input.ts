export const PIN_LENGTH = 4;

export function digitsOnly(text: string): string {
  return text.replace(/[^0-9]/g, "").slice(0, PIN_LENGTH);
}

export function isFullPin(pin: string): boolean {
  return /^[0-9]{4}$/.test(pin);
}

export function waitText(millisLeft: number): string {
  if (millisLeft <= 0) return "";
  const seconds = Math.ceil(millisLeft / 1000);
  if (seconds < 60) return `Try again in ${seconds}s`;
  return `Try again in ${Math.floor(seconds / 60)}m ${seconds % 60}s`;
}
