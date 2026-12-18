export function isPlainVersion(version) {
  return /^\d+\.\d+\.\d+$/.test(version);
}

export function setCargoVersion(cargoText, version) {
  return cargoText.replace(/^version = "[^"]+"$/m, `version = "${version}"`);
}

export function setJsonVersion(jsonText, version) {
  const data = JSON.parse(jsonText);
  data.version = version;
  return `${JSON.stringify(data, null, 2)}\n`;
}
