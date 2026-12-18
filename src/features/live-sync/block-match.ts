export interface BlockMatch {
  oldIndex: number;
  newIndex: number;
}

function lengthTable(oldBlocks: string[], newBlocks: string[]): Uint16Array[] {
  const rows = oldBlocks.length + 1;
  const columns = newBlocks.length + 1;
  const table = Array.from({ length: rows }, () => new Uint16Array(columns));
  for (let row = oldBlocks.length - 1; row >= 0; row--) {
    for (let column = newBlocks.length - 1; column >= 0; column--) {
      table[row][column] =
        oldBlocks[row] === newBlocks[column]
          ? table[row + 1][column + 1] + 1
          : Math.max(table[row + 1][column], table[row][column + 1]);
    }
  }
  return table;
}

export function matchBlocks(oldBlocks: string[], newBlocks: string[]): BlockMatch[] {
  const table = lengthTable(oldBlocks, newBlocks);
  const matches: BlockMatch[] = [];
  let row = 0;
  let column = 0;
  while (row < oldBlocks.length && column < newBlocks.length) {
    if (oldBlocks[row] === newBlocks[column]) {
      matches.push({ oldIndex: row, newIndex: column });
      row++;
      column++;
    } else if (table[row + 1][column] >= table[row][column + 1]) {
      row++;
    } else {
      column++;
    }
  }
  return matches;
}
