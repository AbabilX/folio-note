export function needsCustomFrame(platform: string, label: string) {
  return platform.startsWith("Win") && label === "main";
}
