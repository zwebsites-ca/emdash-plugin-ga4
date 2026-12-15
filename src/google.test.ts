import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  googleFragments,
  normalizeAdsId,
  normalizeContainerId,
  normalizeMeasurementId,
  normalizeVerificationToken,
  searchConsoleMeta,
} from "./google.ts";

const empty = { measurementId: null, containerId: null, adsId: null };

describe("normalizeMeasurementId", () => {
  it("accepts a GA4 measurement ID", () => {
    assert.equal(normalizeMeasurementId("G-ABC123XYZ"), "G-ABC123XYZ");
  });

  it("trims and uppercases the ID", () => {
    assert.equal(normalizeMeasurementId("  g-abc123  "), "G-ABC123");
  });

  it("rejects anything that is not a measurement ID", () => {
    assert.equal(normalizeMeasurementId(""), null);
    assert.equal(normalizeMeasurementId("UA-123"), null);
    assert.equal(normalizeMeasurementId("GTM-ABC"), null);
    assert.equal(normalizeMeasurementId("AW-123"), null);
    assert.equal(normalizeMeasurementId("G-"), null);
    assert.equal(normalizeMeasurementId("<script>"), null);
    assert.equal(normalizeMeasurementId(null), null);
  });
});

describe("normalizeContainerId", () => {
  it("accepts a Tag Manager container ID", () => {
    assert.equal(normalizeContainerId(" gtm-abc123 "), "GTM-ABC123");
  });

  it("rejects other Google IDs", () => {
    assert.equal(normalizeContainerId("G-ABC123"), null);
    assert.equal(normalizeContainerId("GTM-"), null);
    assert.equal(normalizeContainerId("GTM-<script>"), null);
  });
});

describe("normalizeAdsId", () => {
  it("accepts a Google Ads tag ID", () => {
    assert.equal(normalizeAdsId(" aw-123456789 "), "AW-123456789");
  });

  it("rejects measurement and container IDs", () => {
    assert.equal(normalizeAdsId("G-ABC123"), null);
    assert.equal(normalizeAdsId("AW-ABC"), null);
    assert.equal(normalizeAdsId("AW-"), null);
  });
});

describe("normalizeVerificationToken", () => {
  it("keeps the token's case", () => {
    assert.equal(normalizeVerificationToken("  abc123xyz "), "abc123xyz");
    assert.equal(normalizeVerificationToken("AbC_123-xyz"), "AbC_123-xyz");
  });

  it("rejects pasted tags and markup", () => {
    assert.equal(normalizeVerificationToken(""), null);
    assert.equal(
      normalizeVerificationToken(
        '<meta name="google-site-verification" content="abc123xyz">',
      ),
      null,
    );
    assert.equal(normalizeVerificationToken("<script>"), null);
    assert.equal(normalizeVerificationToken(null), null);
  });
});

describe("googleFragments", () => {
  it("loads gtag.js and configures the measurement ID", () => {
    const fragments = googleFragments({ ...empty, measurementId: "G-TEST1234" });
    assert.ok(fragments);
    assert.equal(fragments[0]?.kind, "external-script");
    assert.equal(
      fragments[0]?.src,
      "https://www.googletagmanager.com/gtag/js?id=G-TEST1234",
    );
    assert.match(fragments[1]?.code ?? "", /gtag\('config',"G-TEST1234"\)/);
  });

  it("shares one gtag loader between Analytics and Ads", () => {
    const fragments = googleFragments({
      ...empty,
      measurementId: "G-TEST1234",
      adsId: "AW-123456789",
    });
    assert.ok(fragments);
    assert.equal(
      fragments.filter((fragment) => fragment.kind === "external-script").length,
      1,
    );
    assert.equal(
      fragments[0]?.src,
      "https://www.googletagmanager.com/gtag/js?id=G-TEST1234",
    );
    assert.match(fragments[1]?.code ?? "", /gtag\('config',"G-TEST1234"\)/);
    assert.match(fragments[1]?.code ?? "", /gtag\('config',"AW-123456789"\)/);
  });

  it("uses the Ads ID as the loader when Analytics is blank", () => {
    const fragments = googleFragments({ ...empty, adsId: "AW-123456789" });
    assert.equal(
      fragments?.[0]?.src,
      "https://www.googletagmanager.com/gtag/js?id=AW-123456789",
    );
    assert.match(fragments?.[1]?.code ?? "", /gtag\('config',"AW-123456789"\)/);
  });

  it("installs Tag Manager in the head and a noscript iframe at the start of the body", () => {
    const fragments = googleFragments({ ...empty, containerId: "GTM-ABC123" });
    assert.equal(fragments?.[0]?.placement, "head");
    assert.match(fragments?.[0]?.code ?? "", /"GTM-ABC123"/);
    assert.match(
      fragments?.[0]?.code ?? "",
      /https:\/\/www\.googletagmanager\.com\/gtm\.js\?id=/,
    );
    assert.equal(fragments?.[1]?.placement, "body:start");
    assert.equal(
      fragments?.[1]?.html,
      '<noscript><iframe src="https://www.googletagmanager.com/ns.html?id=GTM-ABC123" height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>',
    );
  });

  it("puts Tag Manager ahead of the Google tag", () => {
    const fragments = googleFragments({
      measurementId: "G-TEST1234",
      containerId: "GTM-ABC123",
      adsId: "AW-123456789",
    });
    assert.equal(fragments?.[0]?.key, "em-ga4-gtm");
    assert.equal(fragments?.[2]?.key, "em-ga4-loader");
  });

  it("adds nothing when every setting is empty or invalid", () => {
    assert.equal(googleFragments(empty), null);
    assert.equal(
      googleFragments({
        measurementId: "not-a-tag",
        containerId: "<script>",
        adsId: "G-TEST1234",
      }),
      null,
    );
  });
});

describe("searchConsoleMeta", () => {
  it("adds the verification meta tag", () => {
    assert.deepEqual(searchConsoleMeta("abc123xyz"), {
      kind: "meta",
      name: "google-site-verification",
      content: "abc123xyz",
      key: "google-site-verification",
    });
  });

  it("adds nothing when the token is empty or invalid", () => {
    assert.equal(searchConsoleMeta(null), null);
    assert.equal(searchConsoleMeta("not a token"), null);
  });
});
