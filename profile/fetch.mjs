// Reads public GitHub numbers for the profile cards and writes profile/data/github.json.
//
//   GITHUB_TOKEN=... node profile/fetch.mjs
//
// With no token it prints why and exits 0, so `npm run build` still renders the
// cards from sample data rather than failing the workflow.
import { writeFile, mkdir } from "node:fs/promises";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const HERE = dirname(fileURLToPath(import.meta.url));
const cfg = JSON.parse(readFileSync(join(HERE, "config.json"), "utf8"));
const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN;

if (!token) {
    console.log("No GITHUB_TOKEN set, so no numbers were fetched.");
    console.log("The cards will render from sample data and say so on their face.");
    console.log("To fetch for real:  GITHUB_TOKEN=<a token with public_repo> npm run fetch");
    process.exit(0);
}

const QUERY = `
query($login: String!) {
  user(login: $login) {
    login
    name
    followers { totalCount }
    contributionsCollection {
      totalCommitContributions
      restrictedContributionsCount
      totalPullRequestContributions
      totalIssueContributions
      contributionCalendar {
        totalContributions
        weeks { contributionDays { date contributionCount } }
      }
    }
    repositories(first: 100, ownerAffiliations: OWNER, isFork: false,
                 orderBy: { field: STARGAZERS, direction: DESC }) {
      totalCount
      nodes {
        name
        stargazerCount
        languages(first: 12, orderBy: { field: SIZE, direction: DESC }) {
          edges { size node { name color } }
        }
      }
    }
  }
}`;

async function graphql(query, variables) {
    const res = await fetch("https://api.github.com/graphql", {
        method: "POST",
        headers: {
            Authorization: `bearer ${token}`,
            "Content-Type": "application/json",
            // A generic client name: the GitHub API wants a User-Agent, and this
            // one identifies the script rather than the person running it.
            "User-Agent": "profile-cards-script",
        },
        body: JSON.stringify({ query, variables }),
    });
    if (!res.ok) throw new Error(`GitHub API ${res.status}: ${await res.text()}`);
    const body = await res.json();
    if (body.errors) throw new Error(`GitHub API: ${JSON.stringify(body.errors)}`);
    return body.data;
}

// The calendar covers one year. Walk it in date order and measure both streaks
// off the same pass, so "longest" and "current" can never disagree.
function streaks(days) {
    let longest = 0, current = 0, runStart = null;
    let best = { length: 0, from: null, to: null };
    for (const d of days) {
        if (d.contributionCount > 0) {
            current += 1;
            if (runStart === null) runStart = d.date;
            if (current > longest) {
                longest = current;
                best = { length: current, from: runStart, to: d.date };
            }
        } else {
            current = 0;
            runStart = null;
        }
    }
    return { current, longest, longestFrom: best.from, longestTo: best.to };
}

const data = await graphql(QUERY, { login: cfg.username });
const u = data.user;
if (!u) throw new Error(`No such GitHub user: ${cfg.username}`);

const c = u.contributionsCollection;
const days = c.contributionCalendar.weeks.flatMap((w) => w.contributionDays);

const bySize = new Map();
let totalBytes = 0;
let stars = 0;
for (const repo of u.repositories.nodes) {
    stars += repo.stargazerCount;
    for (const e of repo.languages.edges) {
        bySize.set(e.node.name, (bySize.get(e.node.name) || 0) + e.size);
        totalBytes += e.size;
    }
}
const languages = [...bySize.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([name, size]) => ({ name, size, pct: (size / totalBytes) * 100 }));

const out = {
    fetchedAt: new Date().toISOString(),
    sample: false,
    login: u.login,
    name: u.name,
    followers: u.followers.totalCount,
    // restrictedContributionsCount is private work, counted only when the
    // account has turned private contributions on. Adding it keeps the commit
    // tower honest for someone whose day job is in private repositories.
    commits: c.totalCommitContributions + c.restrictedContributionsCount,
    pullRequests: c.totalPullRequestContributions,
    issues: c.totalIssueContributions,
    stars,
    repos: u.repositories.totalCount,
    contributions: c.contributionCalendar.totalContributions,
    calendar: days,
    ...streaks(days),
    languages,
};

await mkdir(join(HERE, "data"), { recursive: true });
await writeFile(join(HERE, "data", "github.json"), JSON.stringify(out, null, 2));
console.log(
    `Fetched for ${out.login}: ${out.commits} commits, ${out.pullRequests} PRs, ` +
    `${out.issues} issues, ${out.stars} stars, ${out.repos} repos, ` +
    `${out.contributions} contributions, longest streak ${out.longest} days.`
);
