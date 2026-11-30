import { describe, expect, it } from "vitest";
import { cleanEmail } from "@/lib/site-settings";

describe("president email", () => {
  it("accepts a normal address and ignores surrounding space", () => {
    expect(cleanEmail("  President@TSKInternational.org ")).toBe("president@tskinternational.org");
  });

  it("rejects an address that cannot receive mail", () => {
    expect(cleanEmail("president")).toBeNull();
    expect(cleanEmail("")).toBeNull();
  });
});
