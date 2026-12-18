export interface ThemePreset {
  name: string;
  colors: string[];
}

export const PRESETS: ThemePreset[] = [
  { name: "Lavender", colors: ["#cfc6f2", "#ead9f2"] },
  { name: "Sky", colors: ["#b9d6f5", "#d9ecf7"] },
  { name: "Mint", colors: ["#bfe8d6", "#e0f3e4"] },
  { name: "Peach", colors: ["#f6cdb5", "#f7e2cf"] },
  { name: "Rose", colors: ["#f2bfd0", "#f6dde6"] },
  { name: "Sand", colors: ["#e8dcc4", "#f3ece0"] },
  { name: "Lilac dusk", colors: ["#9d8bd8", "#d39ac4"] },
  { name: "Ocean", colors: ["#4a78c2", "#5fb4c9"] },
  { name: "Forest", colors: ["#3f7a5c", "#9cc07a"] },
  { name: "Sunset", colors: ["#e7795c", "#f2b45c", "#d9658f"] },
  { name: "Indigo", colors: ["#34407e", "#5a4b8c"] },
  { name: "Graphite", colors: ["#3a3d46", "#5b5f6b"] },
  { name: "Berry", colors: ["#7b2f5c", "#b04a6f"] },
  { name: "Aurora", colors: ["#3fae9c", "#6c7fd8", "#b07cd6"] },
  { name: "Lemon", colors: ["#f4e58f", "#f6f0c4"] },
  { name: "Slate", colors: ["#9aa7b8", "#c9d1dc"] },
];

export const PRESETS_PER_PAGE = 8;
