import { describe, expect, it } from "vitest";
import { formatBytes, formatDate } from "@/lib/format";
import { validatePdfFile } from "@/lib/upload-validation";

describe("formatBytes / formatDate", () => {
  it("formats sizes", () => {
    expect(formatBytes(512)).toBe("512 B");
    expect(formatBytes(2048)).toBe("2 KB");
    expect(formatBytes(-1)).toBe("-");
  });
  it("survives invalid dates", () => {
    expect(formatDate("nope")).toBe("-");
  });
});

describe("validatePdfFile", () => {
  const pdf = { name: "a.pdf", size: 10, type: "application/pdf" };
  it("accepts a normal PDF", () => expect(validatePdfFile(pdf)).toBeNull());
  it("rejects other types", () => expect(validatePdfFile({ ...pdf, name: "a.docx", type: "application/msword" })).toMatch(/PDF/));
  it("rejects empty and oversized files", () => {
    expect(validatePdfFile({ ...pdf, size: 0 })).toBe("File kosong.");
    expect(validatePdfFile({ ...pdf, size: 21 * 1024 * 1024 })).toMatch(/20 MB/);
  });
});
