// @ts-check
import { decodeEntities } from "./html.js";

/**
 * Reads a sitemap. A sitemap index lists other sitemaps (Astro writes one), a plain sitemap lists pages.
 * @param {string} xml
 * @returns {{ isIndex: boolean, locations: string[], lastmods: string[] }} `lastmods` holds the dates that are there,
 *   so it is shorter than `locations` when some entries have none.
 */
export function readSitemap(xml) {
    return {
        isIndex: /<sitemapindex[\s>]/.test(xml),
        locations: [...xml.matchAll(/<loc>\s*([\s\S]*?)\s*<\/loc>/g)].map(([, location]) => decodeEntities(location)),
        lastmods: [...xml.matchAll(/<lastmod>\s*([\s\S]*?)\s*<\/lastmod>/g)].map(([, lastmod]) => lastmod),
    };
}
