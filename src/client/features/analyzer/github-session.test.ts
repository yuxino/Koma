import { describe, expect, it } from "vitest";
import { isGithubSession } from "./github-session.js";
describe("session response validation", () => {
  it("accepts an authoritative guest response", () => {
    expect(isGithubSession({ enabled: true, authenticated: false })).toBe(true);
  });
  it("accepts an authenticated response with an account identity", () => {
    expect(isGithubSession({ enabled: true, authenticated: true, user: { id: "1", login: "fixture" } })).toBe(true);
  });
  it.each([null, {}, { authenticated: false }, { enabled: true, authenticated: "false" }, { enabled: true, authenticated: true }, { enabled: true, authenticated: true, user: {} }])("rejects malformed response %j", value => {
    expect(isGithubSession(value)).toBe(false);
  });
});
