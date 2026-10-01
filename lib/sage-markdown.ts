/** Accept the LaTeX delimiters models use without changing literal code. */
export function normalizeSageMarkdown(text: string) {
  // Match fenced code first (including an unfinished fence during streaming),
  // then inline code. Never rewrite LaTeX, HTML or escapes inside those spans.
  const code = /(^ {0,3}(`{3,}|~{3,})[^\n]*\n[\s\S]*?(?:^ {0,3}\2[^\S\n]*(?:\n|$)|(?![\s\S])))|(`+)[^\n]*?\3/gm;
  let result = "";
  let previous = 0;
  const prose = (value: string) => value
    .replace(/\\\[([\s\S]*?)\\\]/g, (_, math: string) => `\n\n$$\n${math.trim()}\n$$\n\n`)
    .replace(/\\\(([\s\S]*?)\\\)/g, (_, math: string) => `$${math.trim()}$`);
  for (const match of text.matchAll(code)) {
    result += prose(text.slice(previous, match.index)) + match[0];
    previous = match.index + match[0].length;
  }
  return result + prose(text.slice(previous));
}
