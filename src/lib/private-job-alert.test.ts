import { describe, expect, it } from "vitest";
import { privateJobLeadAlert } from "@/lib/private-job-alert";

describe("private project broadcasts", () => {
  it("never embeds a customer's raw title, location or contact information", () => {
    const alert = privateJobLeadAlert();
    expect(alert.title).toContain("Craftvaro");
    expect(alert.body).toContain("Sign in");
    const rawSensitiveFields = ["27 Secret Road", "LU4 1AA", "07700 900123", "customer@example.test"];
    for (const value of rawSensitiveFields) {
      expect(JSON.stringify(alert)).not.toContain(value);
    }
    expect(alert).not.toHaveProperty("address");
    expect(alert).not.toHaveProperty("postcode");
  });
});
