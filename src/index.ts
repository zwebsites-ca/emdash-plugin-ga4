import { definePlugin } from "emdash";
import type { PluginDescriptor } from "emdash";
import { gtagFragments } from "./gtag.js";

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
    displayName: "GA4",
    description: "Adds a Google tag to every public page.",
    version: PLUGIN_VERSION,
    capabilities: ["hooks.page-fragments:register"],
    admin: {
      settingsSchema: {
        gtag: {
          type: "string",
          label: "GTAG",
          description:
            "GA4 measurement ID, for example G-XXXXXXXXXX. Saved here and added to every public page. Leave blank to turn it off.",
        },
      },
    },
    hooks: {
      "page:fragments": async (event, ctx) => {
        if (event.page.path.startsWith("/_emdash/")) return null;
        const gtag = await ctx.settings.get<string>("gtag");
        return gtagFragments(gtag);
      },
    },
  });
}

export default createPlugin;
