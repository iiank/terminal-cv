// A nested array is joined into one line, so a long sentence can span several
// lines of JSON.
export function toLines(value) {
  return [].concat(value).map(joinLineParts).filter(Boolean);
}

function joinLineParts(line) {
  if (!Array.isArray(line)) { return line; }

  return line.map((part) => part.trim()).join(' ');
}
