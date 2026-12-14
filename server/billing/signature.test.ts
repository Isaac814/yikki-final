import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { verifyStripeSignature } from "./signature";

const secret = "whsec_test_fixture";
const now = 1_800_000_000;

function sign(body: Buffer, timestamp = now) {
  const digest = createHmac("sha256", secret)
    .update(`${timestamp}.`)
    .update(body)
    .digest("hex");
  return `t=${timestamp},v1=${digest}`;
}

describe("Stripe webhook signature verification", () => {
  it("accepts a valid signature over the exact raw bytes", () => {
    const body = Buffer.from('{"id":"evt_test","type":"checkout.session.completed"}');
    expect(verifyStripeSignature(body, sign(body), secret, now)).toBe(true);
  });

  it("rejects modified payloads, invalid signatures, and stale timestamps", () => {
    const body = Buffer.from('{"id":"evt_test"}');
    expect(verifyStripeSignature(Buffer.from('{ "id":"evt_test"}'), sign(body), secret, now)).toBe(false);
    expect(verifyStripeSignature(body, "t=1800000000,v1=bad", secret, now)).toBe(false);
    expect(verifyStripeSignature(body, sign(body, now - 301), secret, now)).toBe(false);
  });
});
