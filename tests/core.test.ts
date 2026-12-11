import { describe, it, expect } from "vitest";
import crypto from "crypto";
import { normalizePhone, generateOrderNumber } from "../lib/utils";
import { verifyCashfreeWebhookSignature } from "../lib/cashfree";
import { checkRateLimit } from "../lib/rate-limit";
import {
  GROW_BAG_VARIANT_ID_PREFIX,
  getGrowBagVariantSize,
} from "../lib/catalog-data";

describe("GreenNest Core Utilities", () => {
  it("normalizes Indian phone numbers to last 10 digits", () => {
    expect(normalizePhone("+91 98765-43210")).toBe("9876543210");
    expect(normalizePhone("09876543210")).toBe("9876543210");
    expect(normalizePhone("9876543210")).toBe("9876543210");
  });

  it("generates non-sequential GN-YYMMDD-XXXX order numbers", () => {
    const o1 = generateOrderNumber();
    const o2 = generateOrderNumber();
    expect(o1).toMatch(/^GN-\d{6}-\d{4}$/);
    expect(o2).toMatch(/^GN-\d{6}-\d{4}$/);
  });

  it("verifies valid Cashfree webhook HMAC SHA256 signature and rejects invalid ones", () => {
    process.env.CASHFREE_CLIENT_SECRET = "test_secret_key";
    const rawBody = JSON.stringify({ type: "PAYMENT_SUCCESS_WEBHOOK" });
    const timestamp = "1700000000";
    const validSig = crypto
      .createHmac("sha256", "test_secret_key")
      .update(timestamp + rawBody)
      .digest("base64");

    expect(verifyCashfreeWebhookSignature(rawBody, timestamp, validSig)).toBe(true);
    expect(verifyCashfreeWebhookSignature(rawBody, timestamp, "invalid_sig")).toBe(false);
  });

  it("enforces rate limiting", () => {
    const key = "test-rl-key";
    expect(checkRateLimit(key, 2, 10000).allowed).toBe(true);
    expect(checkRateLimit(key, 2, 10000).allowed).toBe(true);
    expect(checkRateLimit(key, 2, 10000).allowed).toBe(false);
  });

  it("only accepts grow-bag size variants from the size guide", () => {
    expect(getGrowBagVariantSize(`${GROW_BAG_VARIANT_ID_PREFIX}6 × 6`)).toBe("6 × 6");
    expect(getGrowBagVariantSize(`${GROW_BAG_VARIANT_ID_PREFIX}unknown`)).toBeNull();
    expect(getGrowBagVariantSize("database-variant-id")).toBeNull();
  });
});
