#!/usr/bin/env node
// @ts-check
import { existsSync } from "node:fs";
import { parseArgs } from "node:util";
import { checkBuild } from "../src/build.js";
import { CONFIG_FILE, loadConfig, parseConfig } from "../src/config.js";
import { checkLive } from "../src/live.js";
import { formatReport } from "../src/report.js";

const USAGE = `Usage:
  site-check build           check the built site before it goes online
  site-check live [address]  check what the live site answers (default: "site" from the config)

Options:
  --config <file>     the config file (default: ${CONFIG_FILE})
  --site <address>    build: the address the site goes online at, instead of the config's
  --dist <folder>     build: the folder with the built site, instead of the config's
  --trailing-slash    build: page addresses end in a slash

With --site, build needs no config file.`;

const { positionals, values } = parseArgs({
    allowPositionals: true,
    options: {
        config: { type: "string", default: CONFIG_FILE },
        site: { type: "string" },
        dist: { type: "string" },
        "trailing-slash": { type: "boolean" },
        help: { type: "boolean", short: "h" },
    },
});
const [command, address] = positionals;

try {
    if (values.help) {
        console.log(USAGE);
    } else if (command === "build") {
        const { report, pageCount } = await checkBuild(await buildConfig(values.config, values));
        console.log(formatReport(`site-check build: ${pageCount} pages`, report));
        process.exitCode = report.errorCount > 0 ? 1 : 0;
    } else if (command === "live") {
        const config = await liveConfig(values.config, address);
        const { report, pageCount } = await checkLive(config);
        console.log(formatReport(`site-check live ${config.site}: ${pageCount} pages`, report));
        process.exitCode = report.errorCount > 0 ? 1 : 0;
    } else {
        console.error(USAGE);
        process.exitCode = 2;
    }
} catch (error) {
    console.error(`site-check: ${error instanceof Error ? error.message : error}`);
    process.exitCode = 2;
}

/**
 * Settings on the command line win over the config file, and with --site no file is needed: the SEO audit checks the
 * build of sites that have none.
 * @param {string} file
 * @param {{ site?: string, dist?: string, "trailing-slash"?: boolean }} options
 */
async function buildConfig(file, { site, dist, "trailing-slash": trailingSlash }) {
    const config = site && !existsSync(file) ? parseConfig({ site }) : await loadConfig(file);
    if (site) config.site = parseConfig({ site }).site;
    if (dist) config.dist = dist;
    if (trailingSlash) config.trailingSlash = true;
    return config;
}

/**
 * An address on the command line checks another host, such as a client's site that has no config file.
 * @param {string} file
 * @param {string | undefined} address
 */
async function liveConfig(file, address) {
    if (!address) return loadConfig(file);
    const { site } = parseConfig({ site: address });
    const config = existsSync(file) ? await loadConfig(file) : parseConfig({ site });
    return { ...config, site };
}
