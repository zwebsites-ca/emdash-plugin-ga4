import * as emdash from "emdash";
import { PluginDescriptor } from "emdash";

//#region src/index.d.ts
declare const PLUGIN_ID = "em-ga4";
declare const PLUGIN_VERSION = "0.1.0";
declare function ga4Plugin(): PluginDescriptor;
declare function createPlugin(): emdash.ResolvedPlugin<emdash.PluginStorageConfig>;
//#endregion
export { PLUGIN_ID, PLUGIN_VERSION, createPlugin, createPlugin as default, ga4Plugin };