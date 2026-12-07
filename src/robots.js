// @ts-check

/**
 * The crawlers that put a site in search results and in the answers of AI assistants: Google, Bing (also behind
 * Copilot), ChatGPT search, Claude, Perplexity and Apple. Training crawlers such as GPTBot and ClaudeBot are not here:
 * keeping those out is the client's choice, and it costs no findability.
 */
export const SEARCH_BOTS = ["Googlebot", "Bingbot", "OAI-SearchBot", "Claude-SearchBot", "PerplexityBot", "Applebot"];

/**
 * @typedef {object} Group
 * @property {string[]} agents The user agents the group is for, in lower case.
 * @property {{ allow: boolean, path: string }[]} rules
 */

/**
 * The sitemap addresses a robots.txt points to.
 * @param {string} robots
 */
export function sitemapsIn(robots) {
    return lines(robots)
        .filter((line) => line.field === "sitemap")
        .map((line) => line.value);
}

/**
 * Whether robots.txt tells every crawler to stay away from the whole site: right for a site that is not open yet, a
 * costly leftover after the handover.
 * @param {string} robots
 */
export function blocksEverything(robots) {
    return !allowsHomePage(rulesFor("*", groups(robots)));
}

/**
 * The search bots robots.txt keeps away from the site. Only the home page is checked: a crawler that may not read it
 * is almost always shut out of the rest too.
 * @param {string} robots
 */
export function blockedSearchBots(robots) {
    const all = groups(robots);
    return SEARCH_BOTS.filter((bot) => !allowsHomePage(rulesFor(bot, all)));
}

/** @param {string} robots */
function groups(robots) {
    /** @type {Group[]} */
    const found = [];
    /** @type {Group | undefined} */
    let current;
    for (const { field, value } of lines(robots)) {
        if (field === "user-agent") {
            // Consecutive user-agent lines share the rules that follow them.
            if (!current || current.rules.length > 0) {
                current = { agents: [], rules: [] };
                found.push(current);
            }
            current.agents.push(value.toLowerCase());
        } else if ((field === "allow" || field === "disallow") && current) {
            current.rules.push({ allow: field === "allow", path: value });
        }
    }
    return found;
}

/**
 * The rules a crawler follows: those of the groups that name it, or else those of the groups for every crawler ("*").
 * @param {string} agent
 * @param {Group[]} groups
 */
function rulesFor(agent, groups) {
    const named = groups.filter((group) => group.agents.includes(agent.toLowerCase()));
    const applying = named.length > 0 ? named : groups.filter((group) => group.agents.includes("*"));
    return applying.flatMap((group) => group.rules);
}

/**
 * The longest matching rule wins and Allow wins a tie, as in RFC 9309 and at Google. An empty Disallow allows all.
 * @param {Group["rules"]} rules
 */
function allowsHomePage(rules) {
    let longest = -1;
    let allowed = true;
    for (const rule of rules) {
        if (!rule.path || !matchesHomePage(rule.path)) continue;
        if (rule.path.length > longest || (rule.path.length === longest && rule.allow)) {
            longest = rule.path.length;
            allowed = rule.allow;
        }
    }
    return allowed;
}

/**
 * Whether a robots.txt path matches "/". A * stands for anything and a $ at the end for the end of the address, so
 * only "/", "*" and that "$" can make up a path that matches it.
 * @param {string} path
 */
function matchesHomePage(path) {
    return ["", "/"].includes(path.replace(/\$$/, "").replaceAll("*", ""));
}

/** @param {string} robots */
function lines(robots) {
    return robots
        .split(/\r?\n/)
        .map((line) => line.replace(/#.*/, "").trim())
        .filter((line) => line.includes(":"))
        .map((line) => {
            const colon = line.indexOf(":");
            return { field: line.slice(0, colon).trim().toLowerCase(), value: line.slice(colon + 1).trim() };
        });
}
