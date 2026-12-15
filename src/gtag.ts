const GTAG_ID = /^G-[A-Z0-9]+$/;

export function normalizeGtag(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const id = value.trim().toUpperCase();
  return GTAG_ID.test(id) ? id : null;
}

export function gtagFragments(value: unknown) {
  const id = normalizeGtag(value);
  if (!id) return null;

  return [
    {
      kind: "external-script" as const,
      placement: "head" as const,
      src: `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`,
      async: true,
      key: "em-ga4-loader",
    },
    {
      kind: "inline-script" as const,
      placement: "head" as const,
      code: `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config',${JSON.stringify(id)});`,
      key: "em-ga4-config",
    },
  ];
}
