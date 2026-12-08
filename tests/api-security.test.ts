import { describe, expect, it } from "vitest";
import { validateUuid, verifySameOrigin } from "@/lib/api/handler";

describe("API Security Helpers", () => {
  it("validates UUID route parameters before database queries", () => {
    const valid = validateUuid("d0000000-0000-4000-8000-000000000001");
    expect(valid.ok).toBe(true);

    const invalid = validateUuid("not-a-uuid-or-sql-injection");
    expect(invalid.ok).toBe(false);
    if (!invalid.ok) {
      expect(invalid.response.status).toBe(400);
    }
  });

  it("enforces same-origin on mutating requests with Origin header", () => {
    const sameOriginReq = new Request("http://localhost:3000/api/machines", {
      method: "POST",
      headers: {
        origin: "http://localhost:3000",
        host: "localhost:3000",
      },
    });
    expect(verifySameOrigin(sameOriginReq)).toBe(true);

    const crossOriginReq = new Request("http://localhost:3000/api/machines", {
      method: "POST",
      headers: {
        origin: "https://evil.example.com",
        host: "localhost:3000",
      },
    });
    expect(verifySameOrigin(crossOriginReq)).toBe(false);
  });
});
