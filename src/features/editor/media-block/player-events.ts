const PASSED_ON = ["Tab", "Escape"];

export function keepsKeyInPlayer(event: KeyboardEvent): boolean {
  return !event.metaKey && !event.ctrlKey && !PASSED_ON.includes(event.key);
}

export function keepEventsInPlayer(player: HTMLElement): () => void {
  const stop = (event: Event) => event.stopPropagation();
  const stopKey = (event: KeyboardEvent) => keepsKeyInPlayer(event) && event.stopPropagation();
  player.addEventListener("mousedown", stop);
  player.addEventListener("dragstart", stop);
  player.addEventListener("keydown", stopKey);
  return () => {
    player.removeEventListener("mousedown", stop);
    player.removeEventListener("dragstart", stop);
    player.removeEventListener("keydown", stopKey);
  };
}
