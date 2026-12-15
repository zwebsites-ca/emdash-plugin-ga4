import { definePlugin } from "emdash";
import type { PluginDescriptor } from "emdash";
import { googleFragments, searchConsoleMeta } from "./google.js";

export const PLUGIN_ID = "em-ga4";
export const PLUGIN_VERSION = "0.1.0";

const ENTRYPOINT = "emdash-plugin-ga4";

export function ga4Plugin(): PluginDescriptor {
  return {
    id: PLUGIN_ID,
    version: PLUGIN_VERSION,
    format: "native",
    entrypoint: ENTRYPOINT,
  };
}

export function createPlugin() {
  return definePlugin({
    id: PLUGIN_ID,
    displayName: "Google tags",
    description:
      "Adds Google Analytics, Tag Manager, Search Console, and Ads to every public page.",
    version: PLUGIN_VERSION,
    capabilities: ["hooks.page-fragments:register"],
    admin: {
      settingsSchema: {
        gtag: {
          type: "string",
          label: "Google Analytics",
          description:
            "Measurement ID, for example G-XXXXXXXXXX. Added to every public page. Leave blank to turn it off.",
        },
        gtm: {
          type: "string",
          label: "Google Tag Manager",
          description:
            "Container ID, for example GTM-XXXXXXX. Added to every public page. Leave blank to turn it off.",
        },
        searchConsole: {
          type: "string",
          label: "Google Search Console",
          description:
            "Verification token from the HTML tag method, for example abc123xyz. Added to every public page. Leave blank to turn it off.",
        },
        ads: {
          type: "string",
          label: "Google Ads",
          description:
            "Google Ads tag ID, for example AW-123456789. Added to every public page. Leave blank to turn it off.",
        },
      },
    },
    hooks: {
      "page:metadata": async (event, ctx) => {
        if (event.page.path.startsWith("/_emdash/")) return null;
        return searchConsoleMeta(await ctx.settings.get<string>("searchConsole"));
      },
      "page:fragments": async (event, ctx) => {
        if (event.page.path.startsWith("/_emdash/")) return null;
        const [measurementId, containerId, adsId] = await Promise.all([
          ctx.settings.get<string>("gtag"),
          ctx.settings.get<string>("gtm"),
          ctx.settings.get<string>("ads"),
        ]);
        return googleFragments({ measurementId, containerId, adsId });
      },
    },
  });
}

export default createPlugin;
