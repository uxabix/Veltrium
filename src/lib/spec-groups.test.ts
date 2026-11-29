import { describe, expect, it } from "vitest";
import { specPlacement } from "./spec-groups";

describe("specification groups", () => {
  it("keeps BJT power with the main ratings and parks output capacitance with parasitic capacitances", () => {
    const power = specPlacement({ code: "npn_pd", label: "Power dissipation (P_D)", unit: "W" });
    const capacitance = specPlacement({ code: "npn_cob", label: "C_ob output capacitance", unit: "pF" });
    expect(power.group).toBe("Power");
    expect(power.importance).toBe("primary");
    expect(capacitance.group).toBe("Parasitic capacitances");
    expect(capacitance.importance).toBe("secondary");
  });

  it("groups MOSFET capacitances together and leaves a crystal load capacitance selectable", () => {
    const input = specPlacement({ code: "nmos_ciss", label: "Input capacitance (C_iss)", unit: "pF" });
    const output = specPlacement({ code: "nmos_coss", label: "Output capacitance (C_oss)", unit: "pF" });
    const load = specPlacement({ code: "xtal_cl", label: "Load capacitance (C_L)", unit: "pF" });
    expect(input.group).toBe("Parasitic capacitances");
    expect(output.group).toBe(input.group);
    expect(load.importance).toBe("primary");
    expect(load.group).not.toBe("Parasitic capacitances");
  });
});
