import { createHmac, timingSafeEqual, webcrypto } from "crypto";
import { beforeAll, describe, expect, it } from "vitest";
import { isLocalHost, sessionToken, tokensMatch } from "./session-mac";

beforeAll(() => {
  if (!globalThis.crypto) Object.defineProperty(globalThis, "crypto", { value: webcrypto });
});

describe("session token", () => {
  it("matches a node HMAC of the same payload", async () => {
    const secret = "lab-secret";
    const expected = createHmac("sha256", secret).update("veltrium-session-v1").digest("hex");
    const actual = await sessionToken(secret);
    expect(actual).toBe(expected);
    const left = Buffer.from(actual);
    const right = Buffer.from(expected);
    expect(timingSafeEqual(left, right)).toBe(true);
  });

  it("rejects a different secret and a short token", async () => {
    const token = await sessionToken("one");
    expect(tokensMatch(token, await sessionToken("two"))).toBe(false);
    expect(tokensMatch("abc", "abcd")).toBe(false);
    expect(tokensMatch("", "")).toBe(false);
  });

  it("treats only loopback names as local", () => {
    expect(isLocalHost("localhost:3000")).toBe(true);
    expect(isLocalHost("[::1]:3000")).toBe(true);
    expect(isLocalHost("veltrium.example")).toBe(false);
  });
});
