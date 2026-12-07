import { describe, expect, it } from "vitest";
import { compare } from "./compare";

describe("compare", () => {
  it("exact: arrays aninhados", () => {
    expect(compare([1, [2, 3]], [1, [2, 3]], "exact")).toBe(true);
    expect(compare([1, 2], [2, 1], "exact")).toBe(false);
  });
  it("unordered: ignora a ordem em todos os níveis", () => {
    expect(compare([[2, 1], [3]], [[3], [1, 2]], "unordered")).toBe(true);
    expect(compare([1, 2], [1, 2, 2], "unordered")).toBe(false);
  });
  it("float: tolera erro de arredondamento", () => {
    expect(compare(0.1 + 0.2, 0.3, "float")).toBe(true);
    expect(compare(0.31, 0.3, "float")).toBe(false);
  });
  it("objetos e null", () => {
    expect(compare({ a: 1, b: [1] }, { b: [1], a: 1 }, "exact")).toBe(true);
    expect(compare(null, 0, "exact")).toBe(false);
  });
});
