import { theme } from "./theme.js";

/**
 * Basic terminal markdown renderer for clean CLI presentation.
 */
export function renderMarkdown(md: string): string {
  if (!md) return "";

  const lines = md.split("\n");
  const rendered: string[] = [];
  let inCodeBlock = false;
  let codeLang = "";

  for (const line of lines) {
    if (line.trim().startsWith("```")) {
      if (!inCodeBlock) {
        inCodeBlock = true;
        codeLang = line.trim().slice(3).trim();
        rendered.push(theme.dim(`┌── ${codeLang ? theme.cyan(codeLang) : "code"} ───────────────────────────────`));
      } else {
        inCodeBlock = false;
        rendered.push(theme.dim("└────────────────────────────────────────"));
      }
      continue;
    }

    if (inCodeBlock) {
      rendered.push(`  ${line}`);
      continue;
    }

    // Headers
    if (line.startsWith("### ")) {
      rendered.push(theme.bold(theme.brandLight(line.slice(4))));
    } else if (line.startsWith("## ")) {
      rendered.push(theme.bold(theme.brand(line.slice(3))));
    } else if (line.startsWith("# ")) {
      rendered.push(theme.bold(theme.accent(line.slice(2))));
    } else if (line.trim().startsWith("- ") || line.trim().startsWith("* ")) {
      // Bullets
      const indent = line.match(/^\s*/)?.[0] || "";
      rendered.push(`${indent}${theme.yellow("•")} ${formatInlineMarkdown(line.trim().slice(2))}`);
    } else {
      rendered.push(formatInlineMarkdown(line));
    }
  }

  return rendered.join("\n");
}

function formatInlineMarkdown(text: string): string {
  let res = text;
  // Bold **text**
  res = res.replace(/\*\*(.*?)\*\*/g, (_, p1) => theme.bold(p1));
  // Inline code `code`
  res = res.replace(/`([^`]+)`/g, (_, p1) => theme.code(p1));
  return res;
}
