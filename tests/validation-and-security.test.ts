import { describe, expect, it } from "vitest";
import { buildCsvContent, escapeCsvCell } from "@/lib/utils";
import {
  incidentCreateSchema,
  inviteEmployeeSchema,
  machineCreateSchema,
} from "@/lib/validation/schemas";

describe("CSV Security & Formula Injection Protection", () => {
  it("neutralizes dangerous leading formula characters", () => {
    expect(escapeCsvCell("=cmd|'/C calc'!A0")).toBe("'=cmd|'/C calc'!A0");
    expect(escapeCsvCell("+1+1")).toBe("'+1+1");
    expect(escapeCsvCell("-2+3")).toBe("'-2+3");
    expect(escapeCsvCell("@SUM(A1:A2)")).toBe("'@SUM(A1:A2)");
  });

  it("properly quotes commas and embedded double quotes", () => {
    const csv = buildCsvContent(
      ["Code", "Note"],
      [["CNC-01", 'Fault "A", urgent']]
    );
    expect(csv).toBe('Code,Note\r\nCNC-01,"Fault ""A"", urgent"');
  });
});

describe("Zod Schema Security & Input Validation", () => {
  it("rejects invalid machine codes and excessive intervals", () => {
    const res = machineCreateSchema.safeParse({
      name: "Mill",
      machine_code: "bad code with spaces!",
      category: "CNC",
      factory_location: "Bay 1",
      maintenance_interval_days: 0,
    });
    expect(res.success).toBe(false);
  });

  it("rejects unknown roles in employee invitations", () => {
    const res = inviteEmployeeSchema.safeParse({
      email: "user@example.com",
      full_name: "Test User",
      role: "superadmin",
    });
    expect(res.success).toBe(false);
  });

  it("validates breakdown incident creation payload", () => {
    const valid = incidentCreateSchema.safeParse({
      machine_id: "11111111-1111-4111-8111-111111111111",
      problem_category: "hydraulic",
      priority: "critical",
      title: "Main manifold pressure drop",
      fault_description: "Hydraulic pressure dropped from 210 bar to 40 bar.",
    });
    expect(valid.success).toBe(true);
  });
});
