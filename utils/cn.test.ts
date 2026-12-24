import { describe, expect, it } from "vitest";
import { fontSize } from "@/lib/tokens";
import { cn } from "./cn";

/**
 * tailwind-merge takes any `text-*` class it doesn't know for a text colour, so
 * a label with a fluid size and a colour used to lose whichever came first.
 */
describe("cn", () => {
  it("keeps every fluid size next to a text colour, in either order", () => {
    for (const size of Object.keys(fontSize)) {
      expect(cn(`min-h-11 text-${size}`, "text-fg")).toBe(`min-h-11 text-${size} text-fg`);
      expect(cn("text-fg", `text-${size} text-center`)).toBe(`text-fg text-${size} text-center`);
    }
  });

  it("lets a later fluid size replace an earlier one", () => {
    expect(cn("text-fluid-sm text-fg", "text-fluid-lg")).toBe("text-fg text-fluid-lg");
  });

  it("lets a later text colour replace an earlier one", () => {
    expect(cn("text-fluid-sm text-muted", "text-fg")).toBe("text-fluid-sm text-fg");
  });
});
