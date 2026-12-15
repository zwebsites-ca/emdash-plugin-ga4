import { definePlugin } from "emdash";

//#region src/google.ts
const MEASUREMENT_ID = /^G-[A-Z0-9]+$/;
const CONTAINER_ID = /^GTM-[A-Z0-9]+$/;
const ADS_ID = /^AW-[0-9]+$/;
const VERIFICATION_TOKEN = /^[A-Za-z0-9_-]{1,256}$/;
function normalizeId(value, pattern) {
	if (typeof value !== "string") return null;
	const id = value.trim().toUpperCase();
	return pattern.test(id) ? id : null;
}
function normalizeMeasurementId(value) {
	return normalizeId(value, MEASUREMENT_ID);
}
function normalizeContainerId(value) {
	return normalizeId(value, CONTAINER_ID);
}
function normalizeAdsId(value) {
	return normalizeId(value, ADS_ID);
}
/** Search Console tokens are case-sensitive, so this only trims. */
function normalizeVerificationToken(value) {
	if (typeof value !== "string") return null;
	const token = value.trim();
	return VERIFICATION_TOKEN.test(token) ? token : null;
}
function googleFragments(tags) {
	const measurementId = normalizeMeasurementId(tags.measurementId);
	const containerId = normalizeContainerId(tags.containerId);
	const adsId = normalizeAdsId(tags.adsId);
	const fragments = [];
	if (containerId) fragments.push({
		kind: "inline-script",
		placement: "head",
		code: `(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer',${JSON.stringify(containerId)});`,
		key: "em-ga4-gtm"
	}, {
		kind: "html",
		placement: "body:start",
		html: `<noscript><iframe src="https://www.googletagmanager.com/ns.html?id=${encodeURIComponent(containerId)}" height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>`,
		key: "em-ga4-gtm-noscript"
	});
	const gtagIds = [measurementId, adsId].filter((id) => id !== null);
	const primary = gtagIds[0];
	if (primary) fragments.push({
		kind: "external-script",
		placement: "head",
		src: `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(primary)}`,
		async: true,
		key: "em-ga4-loader"
	}, {
		kind: "inline-script",
		placement: "head",
		code: `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());${gtagIds.map((id) => `gtag('config',${JSON.stringify(id)});`).join("")}`,
		key: "em-ga4-config"
	});
	return fragments.length > 0 ? fragments : null;
}
function searchConsoleMeta(value) {
	const token = normalizeVerificationToken(value);
	if (!token) return null;
	return {
		kind: "meta",
		name: "google-site-verification",
		content: token,
		key: "google-site-verification"
	};
}

//#endregion
//#region src/index.ts
const PLUGIN_ID = "em-ga4";
const PLUGIN_VERSION = "0.1.0";
const ENTRYPOINT = "emdash-plugin-ga4";
function ga4Plugin() {
	return {
		id: PLUGIN_ID,
		version: PLUGIN_VERSION,
		format: "native",
		entrypoint: ENTRYPOINT
	};
}
function createPlugin() {
	return definePlugin({
		id: PLUGIN_ID,
		displayName: "Google tags",
		description: "Adds Google Analytics, Tag Manager, Search Console, and Ads to every public page.",
		version: PLUGIN_VERSION,
		capabilities: ["hooks.page-fragments:register"],
		admin: { settingsSchema: {
			gtag: {
				type: "string",
				label: "Google Analytics",
				description: "Measurement ID, for example G-XXXXXXXXXX. Added to every public page. Leave blank to turn it off."
			},
			gtm: {
				type: "string",
				label: "Google Tag Manager",
				description: "Container ID, for example GTM-XXXXXXX. Added to every public page. Leave blank to turn it off."
			},
			searchConsole: {
				type: "string",
				label: "Google Search Console",
				description: "Verification token from the HTML tag method, for example abc123xyz. Added to every public page. Leave blank to turn it off."
			},
			ads: {
				type: "string",
				label: "Google Ads",
				description: "Google Ads tag ID, for example AW-123456789. Added to every public page. Leave blank to turn it off."
			}
		} },
		hooks: {
			"page:metadata": async (event, ctx) => {
				if (event.page.path.startsWith("/_emdash/")) return null;
				return searchConsoleMeta(await ctx.settings.get("searchConsole"));
			},
			"page:fragments": async (event, ctx) => {
				if (event.page.path.startsWith("/_emdash/")) return null;
				const [measurementId, containerId, adsId] = await Promise.all([
					ctx.settings.get("gtag"),
					ctx.settings.get("gtm"),
					ctx.settings.get("ads")
				]);
				return googleFragments({
					measurementId,
					containerId,
					adsId
				});
			}
		}
	});
}

//#endregion
export { PLUGIN_ID, PLUGIN_VERSION, createPlugin, createPlugin as default, ga4Plugin };