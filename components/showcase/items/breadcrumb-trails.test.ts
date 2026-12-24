import { describe, expect, it } from "vitest";
import { fold } from "./breadcrumb-trails";

/**
 * The fold rule is the heart of the trail: parent and current stay, the second
 * level goes first, then the next ones down, and the root last. Widths include
 * each crumb's separator.
 */
describe("fold", () => {
  const more = 32;

  it("folds nothing when the trail already fits", () => {
    expect(fold([50, 60, 70, 80, 90], 400, more)).toEqual([]);
  });

  it("never folds a two-level trail", () => {
    expect(fold([80, 90], 40, more)).toEqual([]);
  });

  it("never folds a single current page", () => {
    expect(fold([120], 20, more)).toEqual([]);
  });

  it("folds the second level first", () => {
    // 50+60+70+80+90 = 350. Folding index 1 costs the … (32) and saves 60 → 322.
    expect(fold([50, 60, 70, 80, 90], 330, more)).toEqual([1]);
  });

  it("then folds the next levels down, leaving parent and current", () => {
    // After folding 1: 322. Folding 2 saves 70 → 252, which fits in 260.
    expect(fold([50, 60, 70, 80, 90], 260, more)).toEqual([1, 2]);
  });

  it("folds the root last", () => {
    // After 1 and 2: 252. Folding the root saves 50 → 202, which fits in 210.
    expect(fold([50, 60, 70, 80, 90], 210, more)).toEqual([1, 2, 0]);
  });

  it("never folds the parent or the current page, even when nothing fits", () => {
    const hidden = fold([50, 60, 70, 80, 90], 40, more);
    expect(hidden).toEqual([1, 2, 0]);
    expect(hidden).not.toContain(3);
    expect(hidden).not.toContain(4);
  });

  it("on a three-level trail, only the root can fold", () => {
    // Parent is index 1, current is index 2. Order is just the root.
    expect(fold([40, 50, 60], 100, more)).toEqual([0]);
  });

  it("adds the overflow button width only once", () => {
    const widths = [40, 40, 40, 40, 40];
    // Total 200. First fold: 200 + 32 - 40 = 192. Second: 192 - 40 = 152.
    expect(fold(widths, 192, more)).toEqual([1]);
    expect(fold(widths, 152, more)).toEqual([1, 2]);
  });
});
