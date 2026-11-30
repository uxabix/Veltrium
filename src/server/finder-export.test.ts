import { describe, expect, it } from "vitest";
import { finderToCsv, finderToJson, finderToPdf, type ExportTable } from "./finder-export";

const table: ExportTable = {
  conditions: ["Text: NPN", "Types: BJTs (NPN)"],
  headers: ["Part", "On hand"],
  rows: [["Test BJT", "0"]],
};

describe("finder export", () => {
  it("writes conditions as comments and then the table", () => {
    const csv = finderToCsv(table);
    expect(csv).toContain("# Text: NPN");
    expect(csv).toContain("Part,On hand");
    expect(csv).toContain("Test BJT,0");
  });

  it("omits conditions from JSON when they were not requested", () => {
    const json = JSON.parse(finderToJson({ ...table, conditions: null }));
    expect(json.conditions).toBeUndefined();
    expect(json.rows[0].Part).toBe("Test BJT");
  });

  it("builds a PDF document", () => {
    const pdf = finderToPdf(table).toString("latin1");
    expect(pdf.startsWith("%PDF-1.4")).toBe(true);
    expect(pdf).toContain("%%EOF");
    expect(pdf).toContain("Test BJT");
  });
});
