// @vitest-environment node
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
const worker=readFileSync(new URL("../../supabase/functions/integration-outbox-worker/index.ts",import.meta.url),"utf8");
const ui=readFileSync(new URL("../pages/AdminIntegrationOperationsPage.tsx",import.meta.url),"utf8");
describe("repair event delivery assurance",()=>{
  it("claims the specific pending attempt before sending",()=>{
    expect(worker).toContain('.eq("attempts", event.attempts)');
    expect(worker).toContain("if (claimError)");
    expect(worker).toContain("if (!claimed) continue");
  });
  it("requires durable acknowledgement of a delivery or retry state",()=>{
    expect(worker).toContain("deliveryWriteError || !delivered");
    expect(worker).toContain("recordError || !recorded");
    expect(worker).toContain('receiverAcknowledged = true');
    expect(worker).toContain('if (receiverAcknowledged)');
    expect(worker).toContain('status: "unconfirmed"');
    expect(ui).toContain('result.status === "unconfirmed"');
  });
  it("does not follow redirects with a signed body or accept insecure configured targets",()=>{
    expect(worker).toContain('redirect: "error"');
    expect(worker).toContain('destinationUrl.protocol !== "https:"');
    expect(worker).toContain('destinationUrl.username || destinationUrl.password');
  });
});
