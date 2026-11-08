import { describe, expect, it } from "vitest";
import { linkifyCitations, sourceIdFromHref } from "@/lib/citations";

describe("linkifyCitations", () => {
  const ids = new Set(["S1", "S3"]);

  it("turns markers into cite links", () => {
    expect(linkifyCitations("A [S1][S3].", ids)).toBe("A [S1](cite:S1)[S3](cite:S3).");
  });
  it("removes markers that have no matching citation", () => {
    expect(linkifyCitations("B [S2].", ids)).toBe("B .");
  });
  it("handles grouped markers", () => {
    expect(linkifyCitations("C [S1, S2, S3]", ids)).toBe("C [S1](cite:S1)[S3](cite:S3)");
  });
  it("leaves text without markers alone", () => {
    expect(linkifyCitations("plain", ids)).toBe("plain");
  });
});

describe("sourceIdFromHref", () => {
  it("reads cite hrefs only", () => {
    expect(sourceIdFromHref("cite:S3")).toBe("S3");
    expect(sourceIdFromHref("https://example.com")).toBeNull();
    expect(sourceIdFromHref(undefined)).toBeNull();
  });
});
