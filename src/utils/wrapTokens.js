// A chip's padding and border.
const CHIP_EXTRA_COLUMNS = 2;

// Hard-wrapped rather than left to CSS, so each visible row gets its own line number.
export function wrapTokens(tokens, width) {
  const hangingIndent = hangingIndentOf(tokens);
  const rows = [];
  let row = [];
  let rowWidth = 0;

  function place(className, text, columns) {
    row.push({ className, text });
    rowWidth += columns;
  }

  function finishRow() {
    if (row.length) { rows.push(row); }
    row = [];
    rowWidth = 0;
  }

  function indentContinuationRow() {
    if (!hangingIndent) { return; }

    row.push({ text: ' '.repeat(hangingIndent) });
    rowWidth = hangingIndent;
  }

  for (const token of tokens) {
    for (const piece of splitIntoPieces(token)) {
      const columns = columnsTakenBy(token, piece);

      if (rowWidth + columns <= width) {
        place(token.className, piece, columns);
        continue;
      }

      if (isWhitespace(piece)) { continue; }

      // Overflow rather than leave a numbered row holding only indentation.
      if (!hasVisibleText(row)) {
        place(token.className, piece, columns);
        continue;
      }

      finishRow();
      indentContinuationRow();
      place(token.className, piece, columns);
    }
  }

  finishRow();
  return rows.length ? rows : [tokens];
}

// Wrapped rows indent under the text after a marker such as "- " or "> ".
function hangingIndentOf(tokens) {
  const first = tokens[0];
  return first && first.hang ? first.text.length : 0;
}

function isChip(token) {
  return token.className === 'chip';
}

// Chips are never split, so a multi-word chip stays one box.
function splitIntoPieces(token) {
  if (isChip(token)) { return [token.text]; }

  return token.text.split(/(\s+)/).filter(Boolean);
}

function columnsTakenBy(token, piece) {
  return isChip(token) ? piece.length + CHIP_EXTRA_COLUMNS : piece.length;
}

function isWhitespace(piece) {
  return /^\s+$/.test(piece);
}

function hasVisibleText(row) {
  return row.some((token) => token.text.trim());
}
