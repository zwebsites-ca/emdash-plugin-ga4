const MEASUREMENT_ID = /^G-[A-Z0-9]+$/;
const CONTAINER_ID = /^GTM-[A-Z0-9]+$/;
const ADS_ID = /^AW-[0-9]+$/;
const VERIFICATION_TOKEN = /^[A-Za-z0-9_-]{1,256}$/;

function normalizeId(value: unknown, pattern: RegExp): string | null {
  if (typeof value !== "string") return null;
  const id = value.trim().toUpperCase();
  return pattern.test(id) ? id : null;
}

export function normalizeMeasurementId(value: unknown): string | null {
  return normalizeId(value, MEASUREMENT_ID);
}

export function normalizeContainerId(value: unknown): string | null {
  return normalizeId(value, CONTAINER_ID);
}

export function normalizeAdsId(value: unknown): string | null {
  return normalizeId(value, ADS_ID);
}

/** Search Console tokens are case-sensitive, so this only trims. */
export function normalizeVerificationToken(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const token = value.trim();
  return VERIFICATION_TOKEN.test(token) ? token : null;
}

export interface GoogleTags {
  measurementId: unknown;
  containerId: unknown;
  adsId: unknown;
}

export function googleFragments(tags: GoogleTags) {
  const measurementId = normalizeMeasurementId(tags.measurementId);
  const containerId = normalizeContainerId(tags.containerId);
  const adsId = normalizeAdsId(tags.adsId);
  const fragments = [];

  if (containerId) {
    fragments.push(
      {
        kind: "inline-script" as const,
        placement: "head" as const,
        code: `(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer',${JSON.stringify(containerId)});`,
        key: "em-ga4-gtm",
      },
      {
        kind: "html" as const,
        placement: "body:start" as const,
        html: `<noscript><iframe src="https://www.googletagmanager.com/ns.html?id=${encodeURIComponent(containerId)}" height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>`,
        key: "em-ga4-gtm-noscript",
      },
    );
  }

  const gtagIds = [measurementId, adsId].filter((id) => id !== null);
  const primary = gtagIds[0];
  if (primary) {
    fragments.push(
      {
        kind: "external-script" as const,
        placement: "head" as const,
        src: `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(primary)}`,
        async: true,
        key: "em-ga4-loader",
      },
      {
        kind: "inline-script" as const,
        placement: "head" as const,
        code: `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());${gtagIds.map((id) => `gtag('config',${JSON.stringify(id)});`).join("")}`,
        key: "em-ga4-config",
      },
    );
  }

  return fragments.length > 0 ? fragments : null;
}

export function searchConsoleMeta(value: unknown) {
  const token = normalizeVerificationToken(value);
  if (!token) return null;

  return {
    kind: "meta" as const,
    name: "google-site-verification",
    content: token,
    key: "google-site-verification",
  };
}
