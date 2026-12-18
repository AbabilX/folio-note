const VERSION_PATTERN = /^(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?$/;

export function isValidVersion(version) {
  return VERSION_PATTERN.test(version);
}

function comparePart(left, right) {
  const leftIsNumber = /^\d+$/.test(left);
  const rightIsNumber = /^\d+$/.test(right);
  if (leftIsNumber && rightIsNumber) return Math.sign(Number(left) - Number(right));
  if (leftIsNumber !== rightIsNumber) return leftIsNumber ? -1 : 1;
  return left === right ? 0 : left < right ? -1 : 1;
}

function comparePreRelease(left, right) {
  if (!left || !right) return left === right ? 0 : left ? -1 : 1;
  const leftParts = left.split(".");
  const rightParts = right.split(".");
  for (let index = 0; index < Math.min(leftParts.length, rightParts.length); index++) {
    const difference = comparePart(leftParts[index], rightParts[index]);
    if (difference) return difference;
  }
  return leftParts.length - rightParts.length;
}

export function compareVersions(left, right) {
  const leftMatch = left.match(VERSION_PATTERN);
  const rightMatch = right.match(VERSION_PATTERN);
  if (!leftMatch || !rightMatch) throw new Error(`bad version: ${leftMatch ? right : left}`);
  for (let index = 1; index <= 3; index++) {
    const difference = Number(leftMatch[index]) - Number(rightMatch[index]);
    if (difference) return difference;
  }
  return comparePreRelease(leftMatch[4], rightMatch[4]);
}
