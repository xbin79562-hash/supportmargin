import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import {
  computeScenario,
  getDefaultAssumptions,
  getDefaultInputs,
} from "../src/lib/pricing/engine.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

export const REPORT_SCHEMA_VERSION = 1;

const REQUEST_TIMEOUT_MS = 15_000;
const DEFAULT_HOURS = 24;
const DEFAULT_SUBREDDITS = ["shopify", "ecommerce"];
const DEFAULT_USER_AGENT = "SupportMarginRadar/1.0 (read-only research monitor)";
const MAX_MATCHES = 10;
const OAUTH_TOKEN_URL = "https://www.reddit.com/api/v1/access_token";
const REDDIT_WWW_ORIGIN = "https://www.reddit.com";

// Dual keyword sets. A post must touch BOTH sets to be worth a human look.
const BRAND_SUPPORT_WORDS = [
  "gorgias",
  "zendesk",
  "intercom",
  "freshdesk",
  "helpdesk",
  "help desk",
  "customer service",
  "customer support",
  "support tool",
  "support software",
  "support platform",
  "support ticket",
  "live chat",
  "chat support",
  "ticketing",
];

const COST_SELECTION_WORDS = [
  "cost",
  "price",
  "pricing",
  "expensive",
  "bill",
  "billing",
  "overage",
  "per resolution",
  "charge",
  "charges",
  "budget",
  "cheaper",
  "alternative",
  "alternatives",
  "switch",
  "switching",
  "replace",
  "compare",
  "comparison",
  "fee",
  "fees",
  "rate",
  "quote",
  "too much",
  "worth it",
  "ai agent",
  "ai support",
  "ai customer service",
];

// Recruiting and self-promotion are never actionable for this radar.
const EXCLUSION_PATTERNS = [
  /\b(?:we(?:'|’)?re|is|are)\s+hiring\b/i,
  /\b(?:job|career|recruit(?:ing|ment)?)\s+(?:opening|post|opportunity|role)\b/i,
  /\bfreelanc(?:e|er|ers)\b/i,
  /\blooking\s+for\s+(?:a\s+)?(?:job|work|freelance|freelancer)\b/i,
  /\b(?:available|open)\s+for\s+(?:hire|work)\b/i,
  /\b(?:promo|discount|affiliate|referral)\s+code\b/i,
  /\b(?:use|check\s+out|try)\s+(?:our|my)\s+(?:link|code|product|tool|app)\b/i,
  /\bdm\s+me\b/i,
  /\bsponsored\b/i,
  /\b(?:our|my)\s+(?:tool|app|saas|platform|startup|agency)\b/i,
  /\b(?:we|i)\s+(?:build|built|make|offer|provide|sell)\s+(?:a|an|our|the)\b/i,
];

const INTENT_PRIORITY = {
  "gorgias-billing": "P0",
  "helpdesk-alternative": "P1",
  "ai-support-cost": "P2",
};

const PRIORITY_RANK = { P0: 0, P1: 1, P2: 2 };

const PAIN_BY_INTENT = {
  "gorgias-billing":
    "Trying to work out why the Gorgias bill keeps climbing on ticket overage and AI resolution charges.",
  "helpdesk-alternative":
    "Weighing up helpdesk options and trying to predict the real monthly cost before switching.",
  "ai-support-cost":
    "Asking what AI support actually costs once per-resolution charges are included.",
};

const BILLING_WORDS =
  /\b(?:bill|billing|charged|charges?|overage|fee|fees|price|pricing|cost|expensive|ai\s+resolution)/i;
const ALTERNATIVE_WORDS =
  /\b(?:alternative|alternatives|switch|switching|replace|compare|comparison|looking\s+for|recommend(?:ation)?|other\s+option)/i;
const AI_WORDS =
  /\b(?:ai\s+agent|ai\s+support|ai\s+customer\s+service|ai\s+chatbot|ai\s+resolution|automation|automated\s+reply)/i;

export const FALLBACK_INPUTS = Object.freeze(getDefaultInputs());

// ---------------------------------------------------------------------------
// Small pure helpers
// ---------------------------------------------------------------------------
export function isPlainObject(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function textOf(post) {
  return `${post?.title ?? ""} ${post?.body ?? ""}`.replace(/\s+/g, " ").trim();
}

function lowerText(post) {
  return textOf(post).toLowerCase();
}

function toIsoDate(value) {
  if (typeof value === "number" && Number.isFinite(value)) {
    const fromNumber = value > 1e11 ? value : value * 1000;
    return new Date(fromNumber).toISOString();
  }
  if (typeof value !== "string") return null;
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) ? new Date(parsed).toISOString() : null;
}

function decodeEntities(value) {
  return String(value ?? "")
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&#(\d+);/g, (_, digits) => String.fromCharCode(Number(digits)))
    .replace(/&#x([0-9a-f]+);/gi, (_, digits) =>
      String.fromCharCode(parseInt(digits, 16)),
    )
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&(?:apos|#39);/gi, "'")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&");
}

export function stripHtml(value) {
  return decodeEntities(value)
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

// ---------------------------------------------------------------------------
// CLI / configuration
// ---------------------------------------------------------------------------
export function parseArgs(argv = []) {
  const flags = new Set(["--dry-run"]);
  const valueOptions = new Set([
    "--hours",
    "--subreddits",
    "--report-json",
    "--report-md",
  ]);
  const seenFlags = new Set();
  const values = new Map();
  const unknownArgs = [];
  const errors = [];

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];

    if (flags.has(arg)) {
      seenFlags.add(arg);
      continue;
    }

    if (valueOptions.has(arg)) {
      const value = argv[index + 1];
      if (!value || value.startsWith("--")) {
        errors.push(`Missing value for ${arg}`);
        continue;
      }
      values.set(arg, value);
      index += 1;
      continue;
    }

    if (arg.startsWith("--") && arg.includes("=")) {
      const separator = arg.indexOf("=");
      const key = arg.slice(0, separator);
      const value = arg.slice(separator + 1);
      if (valueOptions.has(key) && value.length > 0) {
        values.set(key, value);
        continue;
      }
      if (flags.has(key)) {
        errors.push(`${key} does not accept a value`);
        continue;
      }
    }

    unknownArgs.push(arg);
  }

  const rawHours = values.get("--hours");
  const hours = rawHours === undefined ? DEFAULT_HOURS : Number(rawHours);
  if (!Number.isInteger(hours) || hours < 1 || hours > 720) {
    errors.push("--hours must be an integer between 1 and 720");
  }

  const rawSubreddits = values.get("--subreddits");
  const subreddits = (rawSubreddits ?? DEFAULT_SUBREDDITS.join(","))
    .split(",")
    .map((item) => item.trim().replace(/^r\//i, "").toLowerCase())
    .filter(Boolean);
  if (subreddits.length === 0) {
    errors.push("--subreddits must contain at least one subreddit name");
  }
  for (const subreddit of subreddits) {
    if (!/^[a-z0-9_]{1,21}$/.test(subreddit)) {
      errors.push(`Invalid subreddit name: ${subreddit}`);
    }
  }

  return {
    hours: Number.isInteger(hours) ? hours : DEFAULT_HOURS,
    subreddits: [...new Set(subreddits)],
    dryRun: seenFlags.has("--dry-run"),
    reportJson: values.get("--report-json") ?? null,
    reportMd: values.get("--report-md") ?? null,
    unknownArgs,
    errors,
  };
}

export function resolveConfig(env = process.env) {
  const userAgent =
    typeof env.REDDIT_USER_AGENT === "string" && env.REDDIT_USER_AGENT.trim()
      ? env.REDDIT_USER_AGENT.trim()
      : DEFAULT_USER_AGENT;
  const clientId =
    typeof env.REDDIT_CLIENT_ID === "string" && env.REDDIT_CLIENT_ID.trim()
      ? env.REDDIT_CLIENT_ID.trim()
      : null;
  const clientSecret =
    typeof env.REDDIT_CLIENT_SECRET === "string" && env.REDDIT_CLIENT_SECRET.trim()
      ? env.REDDIT_CLIENT_SECRET.trim()
      : null;

  return {
    userAgent,
    clientId,
    clientSecret,
    oauthConfigured: Boolean(clientId && clientSecret),
    partialOauth: Boolean(clientId) !== Boolean(clientSecret),
  };
}

// ---------------------------------------------------------------------------
// Fetching (injectable fetch keeps these exportable and mockable)
// ---------------------------------------------------------------------------
function timedFetch(fetchImpl, url, init) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  return fetchImpl(url, { ...init, signal: controller.signal }).finally(() =>
    clearTimeout(timer),
  );
}

function fetchError(error, { subreddit, channel, stage }) {
  const statusCode = Number.isInteger(error?.statusCode) ? error.statusCode : null;
  const aborted = error?.name === "AbortError" || /aborted|timeout/i.test(error?.message ?? "");
  return {
    subreddit,
    channel,
    stage,
    statusCode,
    kind: aborted ? "timeout" : statusCode ? "http" : "network",
    message: String(error?.message ?? error ?? "Unknown fetch error"),
  };
}

export async function getOAuthToken(config, deps = {}) {
  const fetchImpl = deps.fetch ?? globalThis.fetch;
  const response = await timedFetch(fetchImpl, OAUTH_TOKEN_URL, {
    method: "POST",
    redirect: "follow",
    headers: {
      "user-agent": config.userAgent,
      accept: "application/json",
      authorization: `Basic ${Buffer.from(`${config.clientId}:${config.clientSecret}`).toString("base64")}`,
      "content-type": "application/x-www-form-urlencoded",
    },
    body: "grant_type=client_credentials",
  });
  if (!response.ok) {
    const error = new Error(`OAuth token HTTP ${response.status} ${response.statusText}`.trim());
    error.statusCode = response.status;
    throw error;
  }
  const payload = await response.json();
  if (!payload?.access_token) {
    throw new Error("OAuth token response did not contain access_token");
  }
  return payload.access_token;
}

export function parseOAuthListing(json, { subreddit = "" } = {}) {
  const children = Array.isArray(json?.data?.children) ? json.data.children : [];
  return children
    .map((child) => {
      const data = isPlainObject(child?.data) ? child.data : {};
      if (!data.id) return null;
      return {
        id: String(data.id).replace(/^t3_/, ""),
        title: String(data.title ?? ""),
        link: data.permalink ? `${REDDIT_WWW_ORIGIN}${data.permalink}` : "",
        published: toIsoDate(data.created_utc ?? null),
        body: stripHtml(data.selftext ?? ""),
        subreddit: data.subreddit ?? subreddit,
      };
    })
    .filter(Boolean);
}

function readTag(block, tag) {
  const match = block.match(
    new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tag}>`, "i"),
  );
  return match ? match[1] : null;
}

function readAtomLink(block) {
  const match = block.match(/<link\b[^>]*\bhref\s*=\s*["']([^"']+)["']/i);
  return match ? decodeEntities(match[1]).trim() : "";
}

function normalizeAtomId(rawId) {
  const cleaned = String(rawId ?? "").trim().replace(/^t3_/, "");
  const segments = cleaned.split("/").filter(Boolean);
  const last = segments[segments.length - 1] ?? "";
  return last.split("?")[0];
}

export function parseAtomFeed(xml, { subreddit = "" } = {}) {
  if (typeof xml !== "string" || xml.length === 0) return [];
  const entries = xml.match(/<entry\b[\s\S]*?<\/entry>/gi) ?? [];
  return entries
    .map((block) => {
      const id = normalizeAtomId(readTag(block, "id"));
      const title = stripHtml(readTag(block, "title") ?? "");
      if (!id || !title) return null;
      const published =
        toIsoDate(readTag(block, "published")) ?? toIsoDate(readTag(block, "updated"));
      const content = stripHtml(readTag(block, "content") ?? "");
      const summary = stripHtml(readTag(block, "summary") ?? "");
      return {
        id,
        title,
        link: readAtomLink(block),
        published,
        body: content || summary,
        subreddit,
      };
    })
    .filter(Boolean);
}

export async function fetchSubredditPosts(subreddit, options = {}, deps = {}) {
  const fetchImpl = deps.fetch ?? globalThis.fetch;
  const config = options.config ?? resolveConfig();
  const channel = options.channel ?? "rss";
  const token = options.token ?? null;
  const url =
    channel === "oauth"
      ? `https://oauth.reddit.com/r/${subreddit}/new?limit=50&raw_json=1`
      : `${REDDIT_WWW_ORIGIN}/r/${subreddit}/new/.rss`;
  const headers =
    channel === "oauth"
      ? {
          "user-agent": config.userAgent,
          accept: "application/json",
          authorization: `Bearer ${token}`,
        }
      : {
          "user-agent": config.userAgent,
          accept: "application/atom+xml, application/xml;q=0.9, */*;q=0.1",
        };

  try {
    const response = await timedFetch(fetchImpl, url, {
      method: "GET",
      redirect: "follow",
      headers,
    });
    if (!response.ok) {
      const error = new Error(`HTTP ${response.status} ${response.statusText}`.trim());
      error.statusCode = response.status;
      throw error;
    }
    const raw = await response.text();
    const posts =
      channel === "oauth"
        ? parseOAuthListing(JSON.parse(raw), { subreddit })
        : parseAtomFeed(raw, { subreddit });
    return { posts, channel, error: null };
  } catch (error) {
    return { posts: [], channel, error: fetchError(error, { subreddit, channel, stage: "listing" }) };
  }
}

export async function acquireChannel(config, deps = {}) {
  if (!config.oauthConfigured) {
    return { channel: "rss", token: null, error: null };
  }
  try {
    const token = await getOAuthToken(config, deps);
    return { channel: "oauth", token, error: null };
  } catch (error) {
    return {
      channel: "rss",
      token: null,
      error: fetchError(error, { subreddit: null, channel: "oauth", stage: "token" }),
    };
  }
}

// ---------------------------------------------------------------------------
// Filtering, scoring, intent
// ---------------------------------------------------------------------------
export function filterByWindow(posts, { hours = DEFAULT_HOURS, now = Date.now() } = {}) {
  const cutoff = now - hours * 3_600_000;
  return posts.filter((post) => {
    const published = toIsoDate(post?.published ?? null);
    if (!published) return false;
    const timestamp = Date.parse(published);
    // Small forward tolerance covers clock skew between Reddit and the runner.
    return timestamp >= cutoff && timestamp <= now + 15 * 60_000;
  });
}

export function deduplicatePosts(posts) {
  const seen = new Set();
  const unique = [];
  for (const post of posts) {
    if (!post?.id || seen.has(post.id)) continue;
    seen.add(post.id);
    unique.push(post);
  }
  return unique;
}

export function isPromotionalOrJob(post) {
  const text = textOf(post);
  return text.length > 0 && EXCLUSION_PATTERNS.some((pattern) => pattern.test(text));
}

export function classifyIntent(post) {
  const text = textOf(post);
  const hasGorgias = /\bgorgias\b/i.test(text);
  const hasBilling = BILLING_WORDS.test(text);
  const hasAlternative = ALTERNATIVE_WORDS.test(text);
  const hasAi = AI_WORDS.test(text);

  if (hasGorgias && hasBilling) return "gorgias-billing";
  if (hasAlternative && /\b(?:helpdesk|help desk|support tool|support software|ticketing|zendesk|intercom|freshdesk|gorgias)\b/i.test(text)) {
    return "helpdesk-alternative";
  }
  if (hasAi && hasBilling) return "ai-support-cost";
  return null;
}

export function scorePost(post) {
  const text = lowerText(post);
  if (!text) return null;
  const brandHits = BRAND_SUPPORT_WORDS.filter((word) => text.includes(word));
  const costHits = COST_SELECTION_WORDS.filter((word) => text.includes(word));
  const intent = classifyIntent(post);
  if (!intent || brandHits.length === 0 || costHits.length === 0) return null;
  return {
    intent,
    priority: INTENT_PRIORITY[intent],
    brandHits,
    costHits,
    score: brandHits.length + costHits.length,
  };
}

export function rankMatches(posts, { limit = MAX_MATCHES } = {}) {
  const scored = [];
  for (const post of posts) {
    if (isPromotionalOrJob(post)) continue;
    const result = scorePost(post);
    if (!result) continue;
    scored.push({
      post,
      intent: result.intent,
      priority: result.priority,
      score: result.score,
      brandHits: result.brandHits,
      costHits: result.costHits,
    });
  }

  scored.sort((left, right) => {
    const byPriority = PRIORITY_RANK[left.priority] - PRIORITY_RANK[right.priority];
    if (byPriority !== 0) return byPriority;
    if (left.score !== right.score) return right.score - left.score;
    return (
      Date.parse(right.post.published ?? "") - Date.parse(left.post.published ?? "")
    );
  });

  return scored.slice(0, limit).map((entry) => ({
    id: entry.post.id,
    subreddit: entry.post.subreddit,
    title: entry.post.title,
    link: entry.post.link,
    published: entry.post.published,
    intent: entry.intent,
    priority: entry.priority,
    score: entry.score,
    matchedTerms: [...entry.brandHits, ...entry.costHits],
  }));
}

// ---------------------------------------------------------------------------
// Number extraction + reply drafting (reuses src/lib/pricing/engine.ts)
// ---------------------------------------------------------------------------
export function extractNumbers(post) {
  const text = textOf(post);
  let tickets = null;

  const kTickets = text.match(
    /\b(\d+(?:\.\d+)?)\s*k\b\s*(?:support\s+)?(?:tickets?|conversations?|chats?)/i,
  );
  const plainTickets = text.match(
    /\b(\d{1,3}(?:,\d{3})+|\d{2,})\s*(?:support\s+)?(?:tickets?|conversations?|chats?)/i,
  );
  if (kTickets) {
    tickets = Math.round(Number(kTickets[1]) * 1000);
  } else if (plainTickets) {
    tickets = Number(plainTickets[1].replace(/,/g, ""));
  }
  if (!Number.isFinite(tickets) || tickets < 0 || tickets > 1_000_000) tickets = null;

  const seatMatch = text.match(
    /\b(\d{1,3})\s*(?:support\s+)?(?:agents?|seats?|reps?|representatives?|operators?)\b/i,
  );
  let seats = seatMatch ? Number(seatMatch[1]) : null;
  if (!Number.isFinite(seats) || seats < 1 || seats > 100) seats = null;

  return {
    tickets,
    seats,
    ticketsSource: tickets === null ? "default" : "post",
    seatsSource: seats === null ? "default" : "post",
  };
}

export function resolveInputs(numbers = {}) {
  const defaults = getDefaultInputs();
  return {
    ...defaults,
    tickets: Number.isFinite(numbers.tickets)
      ? numbers.tickets
      : FALLBACK_INPUTS.tickets,
    seats: Number.isFinite(numbers.seats) ? numbers.seats : FALLBACK_INPUTS.seats,
    aiRate: FALLBACK_INPUTS.aiRate,
    billing: FALLBACK_INPUTS.billing,
  };
}

export function assertNoExternalLinks(text) {
  const forbidden = ["http://", "https://", "www.", "supportmargin.com"];
  const found = forbidden.filter((token) =>
    String(text ?? "").toLowerCase().includes(token),
  );
  if (found.length > 0) {
    throw new Error(
      `Reply draft contains forbidden external link token(s): ${found.join(", ")}`,
    );
  }
  return text;
}

function usd(value) {
  return `$${Math.round(Number(value) || 0).toLocaleString("en-US")}`;
}

export function generateReplyDraft(match, deps = {}) {
  const engine = deps.engine ?? { computeScenario, getDefaultAssumptions };
  const numbers = deps.numbers ?? extractNumbers(match);
  const inputs = resolveInputs(numbers);
  const scenario = engine.computeScenario(inputs, engine.getDefaultAssumptions(), "monthly");
  const byKey = Object.fromEntries(
    (scenario.comparisons ?? []).map((item) => [item.key, item]),
  );

  const ticketsText = inputs.tickets.toLocaleString("en-US");
  const seatsText = `${inputs.seats} ${inputs.seats === 1 ? "seat" : "seats"}`;
  const intent = match?.intent ?? "helpdesk-alternative";
  const pain = PAIN_BY_INTENT[intent] ?? PAIN_BY_INTENT["helpdesk-alternative"];

  const main = [
    `Been through a similar bill — with around ${ticketsText} tickets a month and ${seatsText}, the ticket overage plus the per-resolution AI fee can end up mattering more than the base plan.`,
    "Rough example math here — plug in your own plan rates and check current vendor pricing.",
    "I'd split overage from AI charges first; that usually shows which lever actually moves the number.",
  ].join(" ");

  const optional = [
    `Optional follow-up if OP asks: on those same assumptions the modeled monthly figures came out around ${usd(scenario.gorgias.monthly)} for the overage-heavy plan, versus ${usd(byKey.smartsupp?.monthly ?? 0)} for a seat plan with AI packs and ${usd(byKey.text?.monthly ?? 0)} for per-seat plus AI packs.`,
    "Treat those as modeled examples, not quotes.",
  ].join(" ");

  const replyDraft = `${main}\n\n${optional}`;
  assertNoExternalLinks(replyDraft);

  return {
    replyDraft,
    summary: `${pain} (~${ticketsText} tickets/mo, ${seatsText}).`,
    inputs,
    modeled: {
      gorgiasMonthly: scenario.gorgias.monthly,
      smartsuppMonthly: byKey.smartsupp?.monthly ?? null,
      textMonthly: byKey.text?.monthly ?? null,
    },
  };
}

export function buildMatches(posts, deps = {}) {
  const generate = deps.generateReplyDraft ?? generateReplyDraft;
  return rankMatches(posts, deps).map((match) => {
    const numbers = extractNumbers(match);
    const draft = generate(match, { ...deps, numbers });
    return {
      ...match,
      extracted: numbers,
      inputs: draft.inputs,
      summary: draft.summary,
      replyDraft: draft.replyDraft,
      modeled: draft.modeled,
    };
  });
}

// ---------------------------------------------------------------------------
// Report model + rendering
// ---------------------------------------------------------------------------
export function buildReport({
  mode = "live",
  hours = DEFAULT_HOURS,
  subreddits = DEFAULT_SUBREDDITS,
  channel = "rss",
  matches = [],
  errors = [],
  generatedAt = new Date().toISOString(),
} = {}) {
  return {
    schemaVersion: REPORT_SCHEMA_VERSION,
    generatedAt,
    mode,
    hours,
    subreddits,
    channel,
    counts: { matches: matches.length, errors: errors.length },
    matches,
    errors,
  };
}

function cell(value) {
  return String(value ?? "").replace(/\|/g, "\\|").replace(/\n/g, " ");
}

export function renderMarkdown(report) {
  const lines = [
    "# SupportMargin — Daily Reddit Pain Point Radar",
    "",
    `- Generated at (UTC): ${report.generatedAt}`,
    `- Mode: \`${report.mode}\``,
    `- Subreddits: ${report.subreddits.map((item) => `r/${item}`).join(", ") || "(none)"}`,
    `- Window: past ${report.hours} hours`,
    `- Fetch channel: \`${report.channel}\``,
    `- Matches: ${report.counts.matches}`,
    `- Fetch errors: ${report.counts.errors}`,
    "",
    "## Target threads (human review required)",
    "",
  ];

  if (report.matches.length === 0) {
    lines.push("No matching help requests in this window.", "");
  } else {
    report.matches.forEach((match, index) => {
      lines.push(
        `### ${index + 1}. [${match.priority} · ${cell(match.intent)}] ${cell(match.title)}`,
        "",
        `- Subreddit: r/${cell(match.subreddit)}`,
        `- Published (UTC): ${cell(match.published ?? "unknown")}`,
        `- Original thread: [${cell(match.title)}](${match.link})`,
        `- Extracted inputs: ${match.extracted?.tickets ?? "n/a"} tickets (${match.extracted?.ticketsSource ?? "default"}), ${match.extracted?.seats ?? "n/a"} seats (${match.extracted?.seatsSource ?? "default"})`,
        `- Modeled inputs: ${match.inputs?.tickets ?? "n/a"} tickets, ${match.inputs?.aiRate ?? "n/a"}% AI resolution, ${match.inputs?.seats ?? "n/a"} seats`,
        `- Pain point: ${cell(match.summary)}`,
        "",
        "<details><summary>Suggested Reply (Human Review Required)</summary>",
        "",
        "```text",
        match.replyDraft,
        "```",
        "",
        "</details>",
        "",
      );
    });
  }

  lines.push("## Fetch errors", "");
  if (report.errors.length === 0) {
    lines.push("None.");
  } else {
    lines.push("| Subreddit | Channel | Stage | Status | Kind | Message |");
    lines.push("| --- | --- | --- | --- | --- | --- |");
    for (const error of report.errors) {
      lines.push(
        `| ${cell(error.subreddit ?? "global")} | ${cell(error.channel)} | ${cell(error.stage)} | ${error.statusCode ?? "n/a"} | ${cell(error.kind)} | ${cell(error.message)} |`,
      );
    }
  }

  lines.push(
    "",
    "## Manual handling reminder",
    "",
    "- Never bulk-send these drafts. Open each thread, read the OP's exact situation, and adjust tone and numbers by hand before replying.",
    "- Every figure is modeled, not a vendor quote; confirm current plan rates on the vendor's own pricing page.",
    "- If a thread keeps converting over time, note it in `content-pipeline/01-topics/` as a candidate blog topic.",
    "- This radar is read-only. Nothing here posts to Reddit automatically.",
    "",
  );
  return lines.join("\n");
}

export function writeReports(report, { reportJson = null, reportMd = null } = {}) {
  const written = [];
  const writeOne = (target, content) => {
    if (!target) return;
    const absolute = path.isAbsolute(target) ? target : path.join(root, target);
    fs.mkdirSync(path.dirname(absolute), { recursive: true });
    fs.writeFileSync(absolute, content, "utf8");
    written.push(absolute);
  };
  writeOne(reportJson, `${JSON.stringify(report, null, 2)}\n`);
  writeOne(reportMd, renderMarkdown(report));
  return written;
}

// ---------------------------------------------------------------------------
// CLI
// ---------------------------------------------------------------------------
function runDryRun(options, config) {
  // Exercise the draft path once so the safety assertion is validated offline.
  const sample = buildMatches([
    {
      id: "dryrun_sample",
      subreddit: options.subreddits[0] ?? "shopify",
      title: "Gorgias overage and AI resolution charges are getting expensive — 1,500 tickets, 3 agents",
      link: "",
      published: new Date().toISOString(),
      body: "Looking at alternatives because the bill keeps climbing.",
      intent: "gorgias-billing",
      priority: "P0",
      score: 4,
    },
  ]);
  assertNoExternalLinks(sample[0]?.replyDraft ?? "");

  const report = buildReport({
    mode: "dry-run",
    hours: options.hours,
    subreddits: options.subreddits,
    channel: config.oauthConfigured ? "oauth" : "rss",
    matches: [],
    errors: [],
  });
  report.selfCheck = {
    configValid: true,
    sampleDraftLinkSafety: "passed",
    sampleModeledInputs: sample[0]?.inputs ?? null,
  };

  console.log("DRY-RUN: configuration and offline draft path are valid.");
  console.log(
    `hours=${options.hours} subreddits=${options.subreddits.join(",")} channel=${report.channel}`,
  );
  if (config.partialOauth) {
    console.log("Note: only one OAuth credential is set; live runs will use RSS.");
  }
  console.log("No network requests were made.");
  for (const file of writeReports(report, options)) {
    console.log(`Report written: ${file}`);
  }
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  if (options.unknownArgs.length > 0 || options.errors.length > 0) {
    for (const message of [...options.unknownArgs.map((arg) => `Unknown argument: ${arg}`), ...options.errors]) {
      console.error(`ERROR: ${message}`);
    }
    process.exitCode = 1;
    return;
  }

  const config = resolveConfig();
  if (options.dryRun) {
    runDryRun(options, config);
    return;
  }

  const { channel, token, error: channelError } = await acquireChannel(config);
  const errors = channelError ? [channelError] : [];
  const allPosts = [];

  for (const subreddit of options.subreddits) {
    const result = await fetchSubredditPosts(subreddit, { config, channel, token });
    allPosts.push(...result.posts);
    if (result.error) errors.push(result.error);
    console.log(
      `[FETCH] r/${subreddit} channel=${result.channel} posts=${result.posts.length}${result.error ? ` error=${result.error.kind}:${result.error.statusCode ?? "n/a"}` : ""}`,
    );
  }

  const windowed = filterByWindow(deduplicatePosts(allPosts), { hours: options.hours });
  const matches = buildMatches(windowed);
  const report = buildReport({
    mode: "live",
    hours: options.hours,
    subreddits: options.subreddits,
    channel,
    matches,
    errors,
  });

  console.log(
    `SUMMARY: matches=${matches.length} errors=${errors.length} window=${options.hours}h channel=${channel}`,
  );
  for (const file of writeReports(report, options)) {
    console.log(`Report written: ${file}`);
  }
}

const invokedPath = process.argv[1]
  ? pathToFileURL(path.resolve(process.argv[1])).href
  : null;
if (invokedPath === import.meta.url) {
  await main();
}
