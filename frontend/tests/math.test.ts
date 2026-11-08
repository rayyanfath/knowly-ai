import { describe, expect, it } from "vitest";
import { normalizeMath } from "@/lib/math";

describe("normalizeMath", () => {
  it("converts LaTeX display delimiters \\[ ... \\] to $$ ... $$", () => {
    const input = "Rumus:\n\\[ \\int x^n dx = \\frac{x^{n+1}}{n+1} + C \\]";
    const result = normalizeMath(input);
    expect(result).toContain("$$");
    expect(result).toContain("\\int x^n dx = \\frac{x^{n+1}}{n+1} + C");
  });

  it("converts unescaped brackets around LaTeX integrals to $$", () => {
    const input = "[ \\int (2x^4+5e^x-4\\cos x),dx ]";
    const result = normalizeMath(input);
    expect(result).toContain("$$");
    expect(result).toContain("\\int (2x^4+5e^x-4\\cos x),dx");
  });

  it("converts parenthesized trig and calculus functions to inline math", () => {
    const input = "Integral (e^x) adalah (e^x), sedangkan integral (\\cos x) adalah (\\sin x).";
    const result = normalizeMath(input);
    expect(result).toContain("$\\cos x$");
    expect(result).toContain("$\\sin x$");
    expect(result).toContain("$e^x$");
  });

  it("converts unescaped bracketed fractions to display math", () => {
    const input = "[ \\frac{4x^2-3}{x}=4x-\\frac{3}{x} ]";
    const result = normalizeMath(input);
    expect(result).toContain("$$");
    expect(result).toContain("\\frac{4x^2-3}{x}=4x-\\frac{3}{x}");
  });

  it("handles standard $$ block math without corrupting it", () => {
    const input = "$$\\int x dx$$";
    const result = normalizeMath(input);
    expect(result).toContain("$$\\int x dx$$");
  });
});
