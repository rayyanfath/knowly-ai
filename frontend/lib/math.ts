/**
 * Utility to normalize mathematical formulas and LaTeX delimiters
 * so they can be parsed by remark-math and rendered cleanly with KaTeX.
 */

export function normalizeMath(text: string): string {
  if (!text) return text;

  let result = text;

  // 1. Standard LaTeX block delimiters: \[ ... \] -> \n\n$$ ... $$\n\n
  result = result.replace(/\\\[([\s\S]*?)\\\]/g, (_, math) => `\n\n$$\n${math.trim()}\n$$\n\n`);

  // 2. Standard LaTeX inline delimiters: \( ... \) -> $ ... $
  result = result.replace(/\\\(([\s\S]*?)\\\)/g, (_, math) => `$${math.trim()}$`);

  // 3. Unrendered bracket display math: [ \int ... ] or [ \frac ... ] or [ 2\cdot ... ]
  // Where text starts with `[` and contains LaTeX math backslashes like \int, \frac, \left, \cdot, \sum, \sqrt, etc.
  result = result.replace(/(?:^|\n)\s*\[\s*([\\0-9a-zA-Z\s\S]*?\\[a-zA-Z]+[\s\S]*?)\]\s*(?=\n|$)/g, (_, math) => {
    return `\n\n$$\n${math.trim()}\n$$\n\n`;
  });

  // Also replace any remaining standalone [ \command ... ]
  result = result.replace(/\[\s*(\\[a-zA-Z]+[\s\S]*?)\]/g, (_, math) => {
    return `\n\n$$\n${math.trim()}\n$$\n\n`;
  });

  // 4. Parenthesized math expressions like (\cos x), (\sin x), (\frac{...}{...})
  result = result.replace(/\(\s*(\\[a-zA-Z]+(?:\{[^{}]*\}|[^{}()\n])*)\)/g, (_, math) => {
    return `$${math.trim()}$`;
  });

  // 5. Parenthesized simple math like (x^n) or (x^{n+1}) or (e^x)
  result = result.replace(/\(\s*([a-zA-Z0-9]\^[a-zA-Z0-9{}+-]+)\s*\)/g, (_, math) => {
    return `$${math.trim()}$`;
  });

  // 6. Clean up duplicate newlines around $$
  result = result.replace(/\n{3,}\$\$/g, "\n\n$$").replace(/\$\$\n{3,}/g, "$$\n\n");

  return result;
}
