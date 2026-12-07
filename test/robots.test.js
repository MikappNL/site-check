// @ts-check
import assert from "node:assert/strict";
import { test } from "node:test";
import { blockedSearchBots, blocksEverything, sitemapsIn } from "../src/robots.js";
import { readSitemap } from "../src/sitemap.js";

test("finds the sitemaps robots.txt names", () => {
    assert.deepEqual(sitemapsIn("User-agent: *\nAllow: /\n\nSitemap: https://mikapp.nl/sitemap.xml\n"), ["https://mikapp.nl/sitemap.xml"]);
});

test("sees when every crawler is shut out", () => {
    assert.equal(blocksEverything("User-agent: *\nDisallow: /\n"), true);
    assert.equal(blocksEverything("User-agent: GPTBot\nUser-agent: *\nDisallow: /\n"), true);
});

test("does not mind a partial or bot-specific block", () => {
    assert.equal(blocksEverything("User-agent: *\nDisallow: /__\n"), false);
    assert.equal(blocksEverything("User-agent: *\nAllow: /\n\nUser-agent: BadBot\nDisallow: /\n"), false);
    assert.equal(blocksEverything("# Disallow: /\nUser-agent: *\nAllow: /\n"), false);
    // The longest rule wins, and Allow wins a tie.
    assert.equal(blocksEverything("User-agent: *\nDisallow: /\nAllow: /\n"), false);
});

test("finds the search bots robots.txt keeps out, those of AI assistants included", () => {
    assert.deepEqual(blockedSearchBots("User-agent: *\nAllow: /\n"), []);
    assert.deepEqual(blockedSearchBots("User-agent: *\nAllow: /\n\nUser-agent: OAI-SearchBot\nUser-agent: PerplexityBot\nDisallow: /\n"), [
        "OAI-SearchBot",
        "PerplexityBot",
    ]);
    assert.deepEqual(blockedSearchBots("user-agent: googlebot\ndisallow: /*\n"), ["Googlebot"]);
    // A bot with a group of its own follows only that group.
    assert.deepEqual(blockedSearchBots("User-agent: *\nDisallow: /\n\nUser-agent: Googlebot\nAllow: /\n"), [
        "Bingbot",
        "OAI-SearchBot",
        "Claude-SearchBot",
        "PerplexityBot",
        "Applebot",
    ]);
});

test("leaves training bots and partial blocks alone", () => {
    assert.deepEqual(blockedSearchBots("User-agent: GPTBot\nUser-agent: ClaudeBot\nUser-agent: Google-Extended\nDisallow: /\n\nUser-agent: *\nAllow: /\n"), []);
    assert.deepEqual(blockedSearchBots("User-agent: Googlebot\nDisallow: /admin\nDisallow:\n"), []);
});

test("reads a sitemap and a sitemap index", () => {
    assert.deepEqual(readSitemap("<urlset><url><loc>https://mikapp.nl/?a=1&amp;b=2</loc></url></urlset>"), {
        isIndex: false,
        locations: ["https://mikapp.nl/?a=1&b=2"],
        lastmods: [],
    });
    assert.equal(readSitemap("<sitemapindex><sitemap><loc>https://x.nl/sitemap-0.xml</loc></sitemap></sitemapindex>").isIndex, true);
});

test("reads the lastmod dates of a sitemap", () => {
    const xml = "<urlset><url><loc>https://x.nl/</loc><lastmod> 2026-12-01 </lastmod></url><url><loc>https://x.nl/a</loc></url></urlset>";
    assert.deepEqual(readSitemap(xml).lastmods, ["2026-12-01"]);
});
