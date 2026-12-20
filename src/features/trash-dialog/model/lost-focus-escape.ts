export function isEscapeWithLostFocus(key: string, active: unknown, body: unknown): boolean {
  return key === "Escape" && (active === null || active === body);
}
