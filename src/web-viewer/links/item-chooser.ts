type Chooser = (item: number) => void;

let openFolder: Chooser | null = null;

/** The folder on the screen listens here for clicks on its item links. */
export function onItemChosen(chooser: Chooser) {
  openFolder = chooser;
  return () => {
    if (openFolder === chooser) openFolder = null;
  };
}

/** Nothing happens in a single note: nobody listens. */
export function chooseItem(item: number) {
  openFolder?.(item);
}
