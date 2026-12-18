const RELEASE_URL = "https://assetsbox.ababilx.com/folio-note";
const OFFLINE_ERROR = "could not reach the update server";

export function installCommandFor(platform: string | null): string | null {
  if (platform?.startsWith("darwin")) return `curl -fsSL ${RELEASE_URL}/install.sh | bash`;
  if (platform?.startsWith("windows")) return `irm ${RELEASE_URL}/install.ps1 | iex`;
  return null;
}

export function progressLabel(downloaded: number, total: number): string {
  if (total <= 0) return `${(downloaded / 1_000_000).toFixed(1)} MB`;
  return `${Math.min(100, Math.round((downloaded / total) * 100))}%`;
}

export function manualCheckError(error: string): string {
  if (error === OFFLINE_ERROR) return "Could not reach the update server. Check your internet connection and try again.";
  return `Update check failed: ${error}`;
}
