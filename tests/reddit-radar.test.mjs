import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";

import { computeScenario, getDefaultAssumptions } from "../src/lib/pricing/engine.ts";
import {
  assertNoExternalLinks,
  buildReport,
  buildMatches,
  deduplicatePosts,
  extractNumbers,
  filterByWindow,
  generateReplyDraft,
  isPromotionalOrJob,
  parseArgs,
  parseAtomFeed,
  rankMatches,
  renderMarkdown,
  resolveInputs,
  scorePost,
} from "../scripts/reddit-radar.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const NOW = Date.UTC(2026, 10, 30, 12, 0, 0);

function post(id, title, body = "", extra = {}) {
  return {
    id,
    title,
    body,
    subreddit: "shopify",
    published: new Date(NOW - 60_000).toISOString(),
    link: `https://www.reddit.com/r/shopify/comments/${id}/`,
    ...extra,
  };
}

function readProjectFile(relativePath) {
  return fs.readFileSync(path.join(root, relativePath), "utf8");
}

test("24-hour window keeps fresh posts and drops overdue, invalid and far-future posts", () => {
  const posts = [
    post("fresh", "Gorgias bill", "", { published: new Date(NOW - 2 * 3_600_000).toISOString() }),
    post("recent", "Gorgias bill", "", { published: new Date(NOW - 30 * 60_000).toISOString() }),
    post("edge", "Gorgias bill", "", { published: new Date(NOW - 24 * 3_600_000 + 1_000).toISOString() }),
    post("stale", "Gorgias bill", "", { published: new Date(NOW - 25 * 3_600_000).toISOString() }),
    post("slight-future", "Gorgias bill", "", { published: new Date(NOW + 10 * 60_000).toISOString() }),
    post("far-future", "Gorgias bill", "", { published: new Date(NOW + 2 * 3_600_000).toISOString() }),
    post("invalid", "Gorgias bill", "", { published: "not-a-date" }),
  ];

  const kept = filterByWindow(posts, { hours: 24, now: NOW });
  assert.deepEqual(
    kept.map((item) => item.id),
    ["fresh", "recent", "edge", "slight-future"],
  );

  const shorter = filterByWindow(posts, { hours: 1, now: NOW });
  assert.deepEqual(
    shorter.map((item) => item.id),
    ["recent", "slight-future"],
  );

  assert.deepEqual(
    deduplicatePosts([posts[0], posts[1], posts[2], posts[0], posts[3]]).map(
      (item) => item.id,
    ),
    ["fresh", "recent", "edge", "stale"],
  );
});

test("dual keyword sets, P0 ordering and promo/job exclusion shape the shortlist", () => {
  const posts = [
    post(
      "job",
      "We're hiring a support agent — Gorgias cost",
      "Apply today, salary includes benefits.",
    ),
    post(
      "promo",
      "Check out our tool for Gorgias billing — 20% discount code",
      "Our tool helps everyone.",
    ),
    post(
      "p2",
      "AI support cost per resolution — any idea?",
      "Our customer support team is small; wondering about the fee for ai agent replies.",
    ),
    post(
      "p1",
      "Looking for alternatives to our helpdesk setup",
      "Need to compare support software options before we switch.",
    ),
    post("p0", "Gorgias overage charges are too much", "Looking at our bill this month."),
  ];

  assert.equal(isPromotionalOrJob(posts[0]), true);
  assert.equal(isPromotionalOrJob(posts[1]), true);
  assert.equal(isPromotionalOrJob(posts[2]), false);

  const ranked = rankMatches(posts);
  assert.deepEqual(
    ranked.map((item) => item.id),
    ["p0", "p1", "p2"],
  );
  assert.deepEqual(
    ranked.map((item) => item.priority),
    ["P0", "P1", "P2"],
  );
  assert.equal(ranked[0].intent, "gorgias-billing");
  assert.equal(ranked[1].intent, "helpdesk-alternative");
  assert.equal(ranked[2].intent, "ai-support-cost");
  assert.ok(ranked[0].score > 0);
  assert.ok(ranked[0].matchedTerms.includes("gorgias"));
  assert.ok(ranked[0].matchedTerms.some((term) => term.includes("overage")));

  // A support-only post without a cost/selection term must be dropped.
  assert.equal(
    scorePost(post("soft", "Our customer support team is growing", "We use live chat.")),
    null,
  );

  const noisy = Array.from({ length: 12 }, (_, index) =>
    post(`bulk-${index}`, `Gorgias overage bill ${index}`, "Too expensive, need alternatives."),
  );
  assert.equal(rankMatches(noisy).length, 10);
  assert.equal(rankMatches(noisy, { limit: 3 }).length, 3);
});

test("numbers are extracted from post text and drafts reuse engine.ts without any external link", () => {
  const target = post(
    "numbers",
    "Gorgias bill is too high — 2,500 tickets and 4 agents",
    "We are at 2.5k tickets/mo with 3 seats, looking for alternatives.",
  );

  const numbers = extractNumbers(target);
  assert.equal(numbers.tickets, 2500);
  assert.equal(numbers.seats, 4);
  assert.equal(numbers.ticketsSource, "post");
  assert.equal(numbers.seatsSource, "post");

  const draft = generateReplyDraft(target, { numbers });
  assert.ok(draft.replyDraft.includes("2,500 tickets"));
  assert.ok(draft.replyDraft.includes("4 seats"));
  assert.ok(draft.replyDraft.includes("Rough example math here"));
  assert.ok(draft.replyDraft.includes("Optional follow-up if OP asks"));
  assert.match(draft.replyDraft, /\$\d/);
  assert.doesNotThrow(() => assertNoExternalLinks(draft.replyDraft));

  const scenario = computeScenario(
    resolveInputs(numbers),
    getDefaultAssumptions(),
    "monthly",
  );
  assert.equal(draft.modeled.gorgiasMonthly, scenario.gorgias.monthly);
  assert.equal(draft.modeled.smartsuppMonthly, scenario.comparisons.find((item) => item.key === "smartsupp").monthly);

  const built = buildMatches([target]);
  assert.equal(built.length, 1);
  assert.equal(built[0].replyDraft, draft.replyDraft);
  assert.doesNotThrow(() => assertNoExternalLinks(built[0].replyDraft));

  const bare = extractNumbers(post("bare", "Gorgias overage is expensive", "Need help."));
  assert.equal(bare.tickets, null);
  assert.equal(bare.seats, null);
  assert.equal(bare.ticketsSource, "default");
  assert.deepEqual(resolveInputs(bare), {
    tickets: 1000,
    aiRate: 40,
    seats: 2,
    billing: "monthly",
  });
  const fallbackDraft = generateReplyDraft({ ...target, intent: "gorgias-billing" }, { numbers: bare });
  assert.ok(fallbackDraft.replyDraft.includes("1,000 tickets"));
  assert.ok(fallbackDraft.replyDraft.includes("2 seats"));

  for (const bad of [
    "See http://example.com",
    "See https://example.com",
    "Visit www.example.com",
    "Go to supportmargin.com",
  ]) {
    assert.throws(() => assertNoExternalLinks(bad), /forbidden external link/);
  }
});

test("Atom RSS parsing extracts id, title, link, published, content and summary", () => {
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <entry>
    <id>t3_abc123</id>
    <title>Gorgias &amp; billing overage</title>
    <link href="https://www.reddit.com/r/shopify/comments/abc123/gorgias_billing/" />
    <published>2026-11-30T10:00:00+00:00</published>
    <content type="html">&lt;div class="md"&gt;2,500 tickets and 4 agents, too expensive&lt;/div&gt;</content>
  </entry>
  <entry>
    <id>t3_def456</id>
    <title><![CDATA[Helpdesk alternatives?]]></title>
    <link href="https://www.reddit.com/r/ecommerce/comments/def456/alt/" />
    <updated>2026-11-29T08:00:00+00:00</updated>
    <summary type="html">&lt;p&gt;customer support pricing&lt;/p&gt;</summary>
  </entry>
</feed>`;

  const entries = parseAtomFeed(xml, { subreddit: "shopify" });
  assert.equal(entries.length, 2);

  assert.equal(entries[0].id, "abc123");
  assert.equal(entries[0].title, "Gorgias & billing overage");
  assert.equal(entries[0].link, "https://www.reddit.com/r/shopify/comments/abc123/gorgias_billing/");
  assert.equal(entries[0].published, "2026-11-30T10:00:00.000Z");
  assert.equal(entries[0].body, "2,500 tickets and 4 agents, too expensive");
  assert.equal(entries[0].subreddit, "shopify");

  assert.equal(entries[1].id, "def456");
  assert.equal(entries[1].title, "Helpdesk alternatives?");
  assert.equal(entries[1].published, "2026-11-29T08:00:00.000Z");
  assert.equal(entries[1].body, "customer support pricing");

  assert.deepEqual(parseAtomFeed("", { subreddit: "shopify" }), []);
  assert.deepEqual(parseAtomFeed("<feed></feed>"), []);
});

test("CLI parsing validates hours/subreddits and report rendering keeps the human checklist", () => {
  const parsed = parseArgs([
    "--hours",
    "48",
    "--subreddits",
    "shopify,r/ecommerce,shopify",
    "--dry-run",
    "--report-json",
    "tmp/a.json",
    "--report-md=tmp/a.md",
  ]);
  assert.equal(parsed.hours, 48);
  assert.deepEqual(parsed.subreddits, ["shopify", "ecommerce"]);
  assert.equal(parsed.dryRun, true);
  assert.equal(parsed.reportJson, "tmp/a.json");
  assert.equal(parsed.reportMd, "tmp/a.md");
  assert.deepEqual(parsed.errors, []);

  const defaults = parseArgs([]);
  assert.equal(defaults.hours, 24);
  assert.deepEqual(defaults.subreddits, ["shopify", "ecommerce"]);
  assert.deepEqual(parseArgs(["--hours", "0"]).errors, [
    "--hours must be an integer between 1 and 720",
  ]);
  assert.deepEqual(parseArgs(["--bogus"]).unknownArgs, ["--bogus"]);
  assert.ok(parseArgs(["--report-json"]).errors[0].includes("Missing value"));

  const match = buildMatches([
    post("p0", "Gorgias overage charges are too much", "Looking at our bill this month."),
  ])[0];
  const report = buildReport({
    mode: "live",
    hours: 24,
    subreddits: ["shopify", "ecommerce"],
    channel: "rss",
    matches: [match],
    errors: [{ subreddit: "shopify", channel: "rss", stage: "listing", statusCode: 403, kind: "http", message: "HTTP 403 Forbidden" }],
  });
  assert.deepEqual(report.counts, { matches: 1, errors: 1 });

  const markdown = renderMarkdown(report);
  for (const needle of [
    "- Subreddits: r/shopify, r/ecommerce",
    "- Window: past 24 hours",
    "- Fetch channel: `rss`",
    "- Matches: 1",
    "- Fetch errors: 1",
    "P0 · gorgias-billing",
    "Suggested Reply (Human Review Required)",
    "Manual handling reminder",
    "Never bulk-send",
    "content-pipeline/01-topics/",
    "| 403 | http | HTTP 403 Forbidden |",
  ]) {
    assert.ok(markdown.includes(needle), `Markdown missing: ${needle}`);
  }
  assert.ok(markdown.indexOf("Suggested Reply") < markdown.indexOf("## Fetch errors"));
});

test("reddit-radar.yml declares cron, Node 22, least privilege and zero-hit noise control", () => {
  const wf = readProjectFile(".github/workflows/reddit-radar.yml");
  for (const needle of [
    'cron: "0 1 * * *"',
    "workflow_dispatch:",
    "hours:",
    'default: "24"',
    "dry_run:",
    "concurrency:",
    "cancel-in-progress: true",
    "permissions:",
    "contents: read",
    "issues: write",
    "runs-on: ubuntu-latest",
    'node-version: "22"',
    "run: npm ci",
    "REDDIT_CLIENT_ID: ${{ secrets.REDDIT_CLIENT_ID }}",
    "REDDIT_CLIENT_SECRET: ${{ secrets.REDDIT_CLIENT_SECRET }}",
    "REDDIT_USER_AGENT: ${{ secrets.REDDIT_USER_AGENT }}",
    "tmp/reddit-radar-report.json",
    "tmp/reddit-radar-report.md",
    "$GITHUB_STEP_SUMMARY",
    "actions/upload-artifact@v4",
    "retention-days: 14",
    "actions/github-script@v7",
    "report.mode === 'dry-run'",
    "matches.length === 0 && errors.length === 0",
    "No issue created",
    "state: 'open'",
    "listForRepo",
    "getLabel",
    "createLabel",
    "createComment",
    "issues.create",
    "[Reddit Radar]",
    "[Reddit Radar] Fetch warning",
    "REDDIT_CLIENT_ID` and `REDDIT_CLIENT_SECRET",
  ]) {
    assert.ok(wf.includes(needle), `reddit-radar.yml missing: ${needle}`);
  }

  assert.ok(!wf.includes("contents: write"), "radar workflow must stay read-only for repo contents");
  assert.ok(
    wf.indexOf("report.mode === 'dry-run'") < wf.indexOf("matches.length === 0 && errors.length === 0"),
    "dry-run gate must come before the zero-match gate",
  );
  assert.ok(
    wf.indexOf("listForRepo") < wf.indexOf("createComment"),
    "issue lookup must precede any comment",
  );
});
