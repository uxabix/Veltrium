import { describe, expect, it } from "vitest";
import { describeSpecQuery, parseSpecQuery } from "./spec-query";

describe("specification query", () => {
  it("reads an NPN transistor asked for at least 100 V and 10 A", () => {
    const query = parseSpecQuery("транзистор NPN на минимум 100В и 10А");
    expect(query.categories).toEqual(["BJTs (NPN)"]);
    expect(query.quantities.map((item) => [item.kind, item.si, item.mode])).toEqual([
      ["voltage", 100, "atLeast"],
      ["current", 10, "atLeast"],
    ]);
    expect(describeSpecQuery(query)).toContain("at least 100 V");
    expect(describeSpecQuery(query)).toContain("at least 10 A");
  });

  it("accepts the same ratings in English shorthand", () => {
    const query = parseSpecQuery("NPN 100V 10A");
    expect(query.categories).toEqual(["BJTs (NPN)"]);
    expect(query.quantities.map((item) => item.si)).toEqual([100, 10]);
  });

  it("treats a comparator voltage as a supply the part must accept", () => {
    const query = parseSpecQuery("компаратор на 5В");
    expect(query.categories).toEqual(["Comparators"]);
    expect(query.quantities[0]).toMatchObject({ kind: "voltage", si: 5 });
    expect(describeSpecQuery(query)).toContain("runs at 5 V");
  });

  it("reads a resistor value in kiloohms", () => {
    const russian = parseSpecQuery("резистор 10 кОм");
    const shorthand = parseSpecQuery("resistor 10k");
    expect(russian.categories).toEqual(["Resistors"]);
    expect(russian.quantities[0]).toMatchObject({ kind: "resistance", si: 10000, mode: "auto" });
    expect(shorthand.quantities[0].si).toBe(10000);
  });
});
