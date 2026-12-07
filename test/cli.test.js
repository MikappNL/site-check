// @ts-check
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { after, test } from "node:test";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { goodSite, removeFolders, SITE, writeSite } from "./support/site.js";

after(removeFolders);

const BIN = fileURLToPath(new URL("../bin/site-check.js", import.meta.url));

test("checks a build without a config file, from --site and --dist", async () => {
    const dist = await writeSite(goodSite());
    // Run from the build folder, which has no config file.
    const { stdout } = await promisify(execFile)(process.execPath, [BIN, "build", "--site", SITE, "--dist", dist], { cwd: dist });
    assert.match(stdout, /site-check build: 3 pages, 0 errors, 0 warnings/);
});
