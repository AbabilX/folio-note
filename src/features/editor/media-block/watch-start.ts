interface WatchOptions {
  patience?: number;
  isHidden?: () => boolean;
}

const HAS_NEXT_PICTURE = 3;

export function watchStart(player: HTMLMediaElement, onStuck: () => void, { patience = 6000, isHidden = () => document.hidden }: WatchOptions = {}): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let startedAt = 0;

  function check() {
    const isStuck = !player.paused && player.currentTime === startedAt && player.readyState < HAS_NEXT_PICTURE;
    if (!isStuck) return;
    if (isHidden()) timer = setTimeout(check, patience);
    else onStuck();
  }

  function begin() {
    clearTimeout(timer);
    startedAt = player.currentTime;
    timer = setTimeout(check, patience);
  }

  player.addEventListener("play", begin);
  return () => {
    clearTimeout(timer);
    player.removeEventListener("play", begin);
  };
}
