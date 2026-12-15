import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { gtagFragments, normalizeGtag } from "./gtag.ts";

describe("normalizeGtag", () => {
  it("accepts a GA4 measurement ID", () => {
    assert.equal(normalizeGtag("G-ABC123XYZ"), "G-ABC123XYZ");
  });

  it("trims and uppercases the ID", () => {
    assert.equal(normalizeGtag("  g-abc123  "), "G-ABC123");
  });

  it("rejects anything that is not a measurement ID", () => {
    assert.equal(normalizeGtag(""), null);
    assert.equal(normalizeGtag("UA-123"), null);
    assert.equal(normalizeGtag("G-"), null);
    assert.equal(normalizeGtag("<script>"), null);
    assert.equal(normalizeGtag(null), null);
  });
});

describe("gtagFragments", () => {
  it("loads gtag.js and configures the saved ID", () => {
    const fragments = gtagFragments("G-TEST1234");
    assert.ok(fragments);
    assert.equal(fragments[0]?.kind, "external-script");
    assert.equal(
      fragments[0]?.src,
      "https://www.googletagmanager.com/gtag/js?id=G-TEST1234",
    );
    assert.match(fragments[1]?.code ?? "", /gtag\('config',"G-TEST1234"\)/);
  });

  it("adds nothing when the setting is empty or invalid", () => {
    assert.equal(gtagFragments(null), null);
    assert.equal(gtagFragments("not-a-tag"), null);
  });
});
