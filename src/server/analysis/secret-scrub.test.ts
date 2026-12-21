import { describe, expect, it } from "vitest";
import { scrubSecrets } from "./secret-scrub.js";

describe("secret scrubbing", () => {
  it("removes exact keys and common key patterns from error text", () => {
    const message = "upstream rejected sk-proj-live-secret-key and Bearer abc.def and AIzaSyDummyKeyValue";
    const safe = scrubSecrets(message, ["sk-proj-live-secret-key"]);
    expect(safe).not.toContain("sk-proj-live-secret-key");
    expect(safe).not.toContain("AIzaSyDummyKeyValue");
    expect(safe).toContain("[redacted]");
  });
});
