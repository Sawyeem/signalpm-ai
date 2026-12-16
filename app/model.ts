import { z } from "zod";
export const tag = z.object({
  title: z.string().min(1),
  problem: z.string(),
  solution: z.string(),
  feature: z.string(),
  metric: z.string(),
  impact: z.string(),
  quote: z.string(),
});
export const label = z.object({
  id: z.string(),
  sentiment: z.enum(["Positive", "Neutral", "Negative"]),
  severity: z.enum(["High", "Medium", "Low"]),
  stage: z.string(),
  churn: z.string(),
  follow: z.string(),
  request: z.string(),
  themes: z.array(tag),
});
export type Analysis = z.infer<typeof label>;
export type Row = {
  id: string;
  company: string;
  product: string;
  source: string;
  text: string;
  date: string;
  url: string;
  external: string;
  collected: string;
  rating?: number;
  a?: Analysis;
};
export type Plan = {
  reach: number;
  impact: number;
  confidence: number;
  effort: number;
  lane: string;
  status: string;
  doc?: string;
};
export const profile = {
  company: "",
  product: "",
  website: "",
  competitors: "",
  keywords: "",
  apple: "",
  play: "",
  videos: "",
};
export type Workspace = typeof profile & {
  id: string;
  rows: Row[];
  plans: Record<string, Plan>;
  last?: string;
  error?: string;
  connected?: string;
};
export const score = (p: Plan) =>
  Math.round((p.reach * p.impact * p.confidence) / p.effort) / 100;
export function safeUrl(s: string) {
  try {
    let u = new URL(s);
    return /^https?:$/.test(u.protocol) && !u.username && !u.password
      ? u.href
      : "";
  } catch {
    return "";
  }
}
export function videoId(s: string) {
  let u = new URL(s),
    h = u.hostname.replace(/^(www|m)\./, "");
  let id =
    h === "youtu.be"
      ? u.pathname.slice(1)
      : h === "youtube.com"
        ? u.searchParams.get("v") ||
          u.pathname.match(/^\/(?:shorts|live|embed)\/([^/]+)/)?.[1]
        : "";
  if (!id || !/^[-\w]{11}$/.test(id) || !safeUrl(s))
    throw Error("Enter a valid YouTube video URL");
  return id;
}
export function merge(old: Row[], incoming: Row[]) {
  let seen = new Set<string>();
  return [...old, ...incoming].filter((r) => {
    let k =
      r.source +
      "|" +
      (r.external || r.text.trim().toLowerCase().replace(/\s+/g, " "));
    if (!r.text.trim() || seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}
export const redact = (s: string) =>
  s.replace(
    /\S+@\S+|https?:\/\/\S+|@\w+|\+?\d[\d ().-]{6,}\d|(?:my name is|i am|i'm) [A-Z][a-z]+ [A-Z][a-z]+/gi,
    "[private]",
  );
export function verified(raw: unknown, inputs: { id: string; text: string }[]) {
  let out = z.array(label).parse(raw);
  if (
    out.length !== inputs.length ||
    new Set(out.map((a) => a.id)).size !== inputs.length ||
    out.some((a) => {
      let r = inputs.find((i) => i.id === a.id);
      return (
        !r ||
        a.themes.some(
          (t) =>
            !t.quote.trim() ||
            !r.text.includes(t.quote) ||
            t.quote.includes("[private]") ||
            ["__proto__", "constructor", "prototype"].includes(t.title),
        )
      );
    })
  )
    throw Error("Evidence validation failed. Try analysis again.");
  return out;
}
export function groups(rows: Row[]) {
  let map = new Map<string, { tag: z.infer<typeof tag>; items: Row[] }>();
  for (let r of rows)
    for (let t of r.a?.themes || []) {
      if (!map.has(t.title)) map.set(t.title, { tag: t, items: [] });
      let g = map.get(t.title)!;
      if (!g.items.includes(r)) g.items.push(r);
    }
  return [...map.values()].sort((a, b) => b.items.length - a.items.length);
}
const topics = [
  [
    "False-positive alerts",
    "Healthy equipment triggers unnecessary maintenance.",
    "Alert sensitivity controls",
    "Let operators tune thresholds and preview historical triggers.",
    "False alarms per asset",
    "Fewer unnecessary inspections",
    "flagged a healthy bearing",
    "tunable thresholds",
  ],
  [
    "ERP integration",
    "ERP records fail to sync reliably.",
    "Resilient ERP sync",
    "Add retry handling and a field mapping preview.",
    "Successful sync rate",
    "Less manual reconciliation",
    "lost SAP work orders",
    "a sync retry queue",
  ],
  [
    "Model explainability",
    "Teams struggle to justify predictions.",
    "Prediction breakdown",
    "Show ranked contributing sensors for each prediction.",
    "Explanation usefulness rating",
    "Greater operator trust",
    "hid the risk drivers",
    "an explanation panel",
  ],
  [
    "Complex onboarding",
    "New operators need help getting started.",
    "Guided setup",
    "Walk operators through their first asset connection.",
    "Time to first asset",
    "Faster activation",
    "confused new technicians",
    "a guided setup",
  ],
  [
    "Dashboard usability",
    "Operators struggle to navigate asset views.",
    "Saved dashboard views",
    "Save role-specific filters and layouts.",
    "Time to find an asset",
    "Faster triage",
    "reset the filters",
    "saved views",
  ],
  [
    "Model accuracy",
    "Fault forecasts miss real failures.",
    "Forecast calibration",
    "Compare predictions with actual events by asset class.",
    "Fault recall",
    "More detected faults",
    "missed a real fault",
    "accuracy reports",
  ],
  [
    "Deployment complexity",
    "Rollouts require manual configuration.",
    "Deployment templates",
    "Provide validated reusable site configurations.",
    "Hours per deployment",
    "Shorter rollouts",
    "required manual provisioning",
    "deployment templates",
  ],
];
export function demo(): Workspace {
  let w: Workspace = {
    ...profile,
    id: "demo",
    company: "Nexora AI",
    product: "Industrial Intelligence",
    keywords:
      "Predictive maintenance, supply chain optimization, industrial AI",
    rows: [],
    plans: {},
  };
  for (let i = 0; i < 150; i++) {
    let j = [38, 69, 94, 114, 130, 142, 150].findIndex((n) => i < n),
      [title, problem, feature, solution, metric, impact, issue, request] =
        topics[j];
    let id = "NX-" + (1001 + i),
      site = [
        "Atlanta plant",
        "Dallas depot",
        "Ohio mill",
        "Denver facility",
        "Austin line",
        "Chicago warehouse",
        "Boston lab",
      ][i % 7],
      time = [
        "during handover",
        "on night shift",
        "after the update",
        "during a trial",
        "this morning",
        "during peak load",
      ][Math.floor(i / 7) % 6];
    let churn =
        i % 13 === 0
          ? [
              "We may cancel.",
              "We are testing a competitor.",
              "Renewal is in doubt.",
              "Still open after three tickets.",
            ][i % 4]
          : "",
      positive = !churn && i % 5 < 2,
      neutral = !churn && i % 5 === 2,
      ask = i % 3 !== 0 || neutral;
    let text =
      "At our " +
      site +
      " " +
      time +
      ", " +
      (positive
        ? "we loved the faster diagnostics. The old version " +
          issue +
          " but that’s fixed."
        : neutral
          ? "could you add " + request + "?"
          : "Nexora " + issue + " again. This slowed us down.") +
      (ask && !neutral ? " Please add " + request + "." : "") +
      (churn ? " " + churn : "");
    let date = new Date(
      Date.UTC(2026, 10, 30 - (((i * i * 7) % 61) + (i % 19))),
    )
      .toISOString()
      .slice(0, 10);
    w.rows.push({
      id,
      company: w.company,
      product: w.product,
      source: [
        "Zendesk",
        "Intercom",
        "Slack",
        "YouTube",
        "G2",
        "Zendesk",
        "Intercom",
        "Zendesk",
        "Slack",
        "Google Play",
        "YouTube",
      ][i % 11],
      date,
      collected: "2026-12-01T00:00:00Z",
      external: id,
      url: "",
      text,
      a: {
        id,
        sentiment: positive ? "Positive" : neutral ? "Neutral" : "Negative",
        severity:
          churn || (!positive && !neutral && j < 2)
            ? "High"
            : positive
              ? "Low"
              : "Medium",
        stage: j === 3 ? "Onboarding" : churn ? "Retention" : "Adoption",
        churn,
        follow: churn
          ? "Contact the site lead and agree on a resolution date for " +
            title.toLowerCase() +
            "."
          : "",
        request: ask ? feature : "",
        themes:
          positive || neutral
            ? []
            : [
                {
                  title,
                  problem,
                  feature,
                  solution,
                  metric,
                  impact,
                  quote: text,
                },
              ],
      },
    });
  }
  return w;
}
