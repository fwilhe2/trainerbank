import { describe, expect, it } from "vitest";
import { Rng, hashString } from "./rng";

describe("Rng", () => {
  it("is deterministic for the same seed", () => {
    const a = new Rng("career-1");
    const b = new Rng("career-1");
    for (let i = 0; i < 100; i++) {
      expect(a.next()).toBe(b.next());
    }
  });

  it("produces different sequences for different seeds", () => {
    const a = new Rng("career-1");
    const b = new Rng("career-2");
    const same = Array.from({ length: 20 }, () => a.next() === b.next());
    expect(same.every(Boolean)).toBe(false);
  });

  it("next() stays in [0, 1) and is roughly uniform", () => {
    const rng = new Rng(42);
    let sum = 0;
    const n = 10_000;
    for (let i = 0; i < n; i++) {
      const x = rng.next();
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThan(1);
      sum += x;
    }
    expect(sum / n).toBeGreaterThan(0.48);
    expect(sum / n).toBeLessThan(0.52);
  });

  it("int() covers both bounds inclusively", () => {
    const rng = new Rng(7);
    const seen = new Set<number>();
    for (let i = 0; i < 1000; i++) seen.add(rng.int(1, 6));
    expect([...seen].sort()).toEqual([1, 2, 3, 4, 5, 6]);
  });

  it("gauss() respects clamping and centers on the mean", () => {
    const rng = new Rng(11);
    let sum = 0;
    const n = 5000;
    for (let i = 0; i < n; i++) {
      const x = rng.gauss(50, 10, 0, 99);
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThanOrEqual(99);
      sum += x;
    }
    expect(sum / n).toBeGreaterThan(48);
    expect(sum / n).toBeLessThan(52);
  });

  it("weighted() favors heavier weights", () => {
    const rng = new Rng(3);
    const counts = [0, 0, 0];
    for (let i = 0; i < 3000; i++) counts[rng.weighted([1, 1, 8])]!++;
    expect(counts[2]!).toBeGreaterThan(counts[0]!);
    expect(counts[2]!).toBeGreaterThan(counts[1]!);
  });

  it("shuffle() keeps all elements", () => {
    const rng = new Rng(5);
    const input = [1, 2, 3, 4, 5, 6, 7, 8];
    const out = rng.shuffle(input);
    expect(out.slice().sort((a, b) => a - b)).toEqual(input);
    expect(input).toEqual([1, 2, 3, 4, 5, 6, 7, 8]); // input untouched
  });

  it("hashString is stable", () => {
    expect(hashString("trainerbank")).toBe(hashString("trainerbank"));
    expect(hashString("a")).not.toBe(hashString("b"));
  });
});
