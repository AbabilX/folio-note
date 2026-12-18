export const ACCENTS = [
  { id: "blue", name: "Blue", hex: "#3b6ef5" },
  { id: "purple", name: "Purple", hex: "#7c5cf0" },
  { id: "pink", name: "Pink", hex: "#e0518f" },
  { id: "red", name: "Red", hex: "#e5484d" },
  { id: "orange", name: "Orange", hex: "#ee7b30" },
  { id: "green", name: "Green", hex: "#2f9e5b" },
  { id: "teal", name: "Teal", hex: "#1e9aa8" },
  { id: "graphite", name: "Graphite", hex: "#7d8494" },
];

export function accentColor(id: string) {
  return (ACCENTS.find((accent) => accent.id === id) ?? ACCENTS[0]).hex;
}

export function softColor(hex: string, alpha: number) {
  const red = parseInt(hex.slice(1, 3), 16);
  const green = parseInt(hex.slice(3, 5), 16);
  const blue = parseInt(hex.slice(5, 7), 16);
  return `rgba(${red}, ${green}, ${blue}, ${alpha})`;
}
