"use client";
import { useEffect, useState } from "react";
import {
  Activity,
  LayoutDashboard,
  Database,
  Inbox,
  Lightbulb,
  Map,
  Sparkles,
  ClipboardCheck,
  Settings,
  ChevronDown,
  ChevronRight,
  Plus,
  MessagesSquare,
  Smile,
  TriangleAlert,
  ArrowUpRight,
  Menu,
  X,
  Search,
  Download,
  CalendarDays,
  Layers,
  ArrowRight,
  PanelLeft,
  FlaskConical,
  CheckCircle2,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import Papa from "papaparse";
import { Button as B } from "./ui/button";
import {
  demo,
  profile,
  groups,
  score,
  safeUrl,
  merge,
  videoId,
  type Workspace,
  type Row,
  type Plan,
  type Analysis,
} from "./model";
import { cases, evaluate } from "./evaluation";
const pages = [
  "Overview",
  "Data Sources",
  "Feedback Inbox",
  "Customer Insights",
  "Product Roadmap",
  "Ask AI",
  "Evaluations",
  "Settings",
];
const icons = [
  LayoutDashboard,
  Database,
  Inbox,
  Lightbulb,
  Map,
  Sparkles,
  ClipboardCheck,
  Settings,
];
const sentiments = ["Positive", "Neutral", "Negative"],
  colors = ["#10b981", "#95a4bc", "#fa716a"],
  palette = ["#3268f6", "#8064ec", "#18abc3", "#ef9865", "#ec6498", "#60a5fa"];
const fields = [
  "Company name",
  "Product name",
  "Website URL",
  "Competitors",
  "Keywords",
  "App Store URL",
  "Google Play URL",
  "YouTube video URLs (one per line)",
];
const unique = (a: string[]) => Array.from(new Set(a.filter(Boolean)));
const pct = (n: number, d: number) => Math.round((n * 100) / (d || 1)) + "%";
const empty = ["", "", "", "", "", ""];
function download(name: string, text: string) {
  let a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([text], { type: "text/plain;charset=utf-8" }),
  );
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 500);
}
function Card({
  title,
  children,
  action,
}: {
  title: string;
  children: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <section>
      <div className="between mb-5">
        <h2>{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}
type Point = { finding: string; id: string; quote: string };
export default function Home() {
  const [all, setAll] = useState<Workspace[]>([demo()]),
    [id, setId] = useState("demo"),
    [page, setPage] = useState(0),
    [drawer, setDrawer] = useState(false),
    [select, setSelect] = useState(false),
    [draft, setDraft] = useState(profile),
    [config, setConfig] = useState({
      locked: true,
      ai: false,
      youtube: false,
      cloud: false,
    }),
    [code, setCode] = useState(""),
    [busy, setBusy] = useState(""),
    [error, setError] = useState(""),
    [note, setNote] = useState(""),
    [modal, setModal] = useState(""),
    [evidence, setEvidence] = useState<Row[]>([]),
    [topic, setTopic] = useState(""),
    [days, setDays] = useState(0),
    [filters, setFilters] = useState(empty),
    [manual, setManual] = useState(""),
    [question, setQuestion] = useState(""),
    [chat, setChat] = useState<{ q: string; points: Point[] }[]>([]),
    [results, setResults] = useState<Record<string, number>>({}),
    [editing, setEditing] = useState(""),
    [doc, setDoc] = useState("");
  let w = all.find((x) => x.id === id)!,
    sample = id === "demo";
  async function api(op: string, data: object = {}) {
    let res = await fetch("/api", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + code,
      },
      body: JSON.stringify({ op, ...data }),
    });
    let d = await res.json();
    if (!res.ok) throw Error(d.error);
    return d;
  }
  useEffect(() => {
    api("config")
      .then((c) => {
        setConfig(c);
        if (!c.locked) restore();
      })
      .catch(() => setError("Server unavailable"));
  }, []);
  function restore() {
    try {
      let saved = localStorage.getItem("signal-v1");
      if (saved) setAll(JSON.parse(saved));
    } catch {
      setError("Browser storage unavailable");
    }
  }
  function save(x: Workspace) {
    let next = [...all.filter((t) => t.id !== x.id), x];
    setAll(next);
    if (config.locked) return;
    try {
      localStorage.setItem("signal-v1", JSON.stringify(next));
    } catch {
      setError("Browser storage full. Changes are in memory only.");
    }
  }
  function go(i: number) {
    setPage(i === 8 && config.locked ? 7 : i);
    setModal("");
    setSelect(false);
    setDrawer(false);
    setFilters(empty);
    setNote(
      i === 8 && config.locked
        ? "Public demo only. Unlock private access to create workspaces."
        : "",
    );
    setError("");
    window.scrollTo(0, 0);
  }
  function switchTo(x: Workspace) {
    setId(x.id);
    setChat([]);
    setManual("");
    setQuestion("");
    setDays(0);
    go(0);
  }
  async function run(msg: string, f: () => Promise<void>) {
    setBusy(msg);
    setError("");
    setNote("");
    try {
      await f();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy("");
    }
  }
  function show(title: string, rows: Row[], theme = "") {
    setTopic(theme);
    setEvidence(rows);
    setModal(title);
  }
  let rows = w.rows,
    analyzed = rows.filter((r) => r.a),
    end = Math.max(...rows.map((r) => Date.parse(r.date)), 0);
  let data = analyzed.filter(
      (r) => !days || end - Date.parse(r.date) < days * 86400000,
    ),
    themes = groups(data),
    road = groups(analyzed).filter((g) => g.items.length >= 2);
  let churn = data.filter((r) => r.a!.churn),
    sources = unique(rows.map((r) => r.source)),
    sent = sentiments.map((name) => ({
      name,
      value: data.filter((r) => r.a!.sentiment === name).length,
    }));
  let buckets = Math.max(
    1,
    Math.ceil(
      ((end - Math.min(...data.map((r) => Date.parse(r.date)), end)) /
        86400000 +
        1) /
        12,
    ),
  );
  let trend = Array.from({ length: 12 }, (_, i) => {
    let d = end - (11 - i) * buckets * 86400000;
    return {
      date: new Date(d).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        timeZone: "UTC",
      }),
      Feedback: data.filter(
        (r) =>
          Date.parse(r.date) <= d &&
          Date.parse(r.date) > d - buckets * 86400000,
      ).length,
    };
  });
  let requests = unique(data.map((r) => r.a!.request))
    .map((name) => ({ name, items: data.filter((r) => r.a!.request === name) }))
    .sort((a, b) => b.items.length - a.items.length);
  let plans = road
    .map(({ tag, items }, i) => {
      let p: Plan = Object.hasOwn(w.plans, tag.title)
        ? w.plans[tag.title]
        : {
            reach: items.length,
            impact: 2,
            confidence: 75,
            effort: 2,
            lane: i < 2 ? "Now" : i < 4 ? "Next" : "Later",
            status: "Proposed",
          };
      return { tag, items, p };
    })
    .sort((a, b) => score(b.p) - score(a.p));
  function plan(t: string, p: Plan) {
    save({ ...w, plans: { ...w.plans, [t]: p } });
  }
  function prd(item: (typeof plans)[number]) {
    let { tag: t, p, items } = item;
    setEditing(t.title);
    setDoc(
      p.doc ??
        [
          "# " + t.feature,
          "## Problem\n" + t.problem,
          "## Target persona (assumed)\nA " +
            w.product +
            " user experiencing " +
            t.title,
          "## Customer evidence\n" +
            items
              .slice(0, 6)
              .map(
                (r) =>
                  "- " + r.text + " [" + r.id + "](" + safeUrl(r.url) + ")",
              )
              .join("\n"),
          "## Proposed solution\n" + t.solution,
          "## User stories\nAs a user, I want " +
            t.feature +
            " so I can avoid " +
            t.title +
            ".",
          "## Functional requirements\n" +
            t.solution +
            " Provide clear error and recovery states.",
          "## Acceptance criteria\n- A pilot user can use " +
            t.feature +
            " without assistance.\n- Failures preserve previous data and offer retry.",
          "## Success metrics\nTrack " +
            t.metric +
            " against the pre-launch baseline.",
          "## Risks and assumptions\n" +
            t.impact +
            " is a hypothesis. Validate with a pilot before rollout.",
        ].join("\n\n"),
    );
    setModal("Edit PRD");
  }
  async function analyze(x: Workspace) {
    if (!x.rows.length) {
      go(1);
      setNote("Add feedback below to begin.");
      return;
    }
    for (let i = 0; ; i++) {
      let todo = x.rows.filter((r) => !r.a).slice(0, 12);
      if (!todo.length) break;
      setBusy("Analyzing batch " + (i + 1) + "…");
      let a: Analysis[] = await api("analyze", {
        inputs: todo.map(({ id, text }) => ({ id, text })),
        context: [
          x.company,
          x.product,
          x.keywords,
          x.competitors,
          ...groups(x.rows).map((g) => g.tag.title),
        ].join(", "),
      });
      x = {
        ...x,
        rows: x.rows.map((r) =>
          r.a ? r : { ...r, a: a.find((b) => b.id === r.id) },
        ),
      };
      save(x);
    }
    go(3);
  }
  async function sync(x: Workspace, start = false) {
    let videos = x.videos.trim().split(/\s+/).filter(Boolean);
    try {
      videos.forEach(videoId);
      let incoming: Row[] = await api("youtube", { videos });
      let combined = merge(
        x.rows,
        incoming.map((r) => ({ ...r, company: x.company, product: x.product })),
      );
      setNote(combined.length - x.rows.length + " new comments collected.");
      x = {
        ...x,
        rows: combined,
        connected: x.videos,
        last: new Date().toISOString(),
        error: "",
      };
      save(x);
    } catch (e) {
      save({ ...x, error: (e as Error).message });
      throw e;
    }
    if (start && x.rows.length) await analyze(x);
  }
  function add(records: Record<string, string>[], source: string) {
    let now = new Date().toISOString();
    if (
      records.length > 500 ||
      records.some(
        (r) =>
          !r.text?.trim() ||
          r.text.length > 12000 ||
          (r.url && !safeUrl(r.url)) ||
          (r.date &&
            (!/^\d{4}-\d\d-\d\d$/.test(r.date) ||
              !Number.isFinite(Date.parse(r.date)))) ||
          (r.rating && !(+r.rating >= 1 && +r.rating <= 5)),
      )
    )
      throw Error(
        "Check text, date (YYYY-MM-DD), URL and rating (1–5). Max 500 rows of 12,000 characters.",
      );
    let combined = merge(
      rows,
      records.map((r) => ({
        id: crypto.randomUUID(),
        company: w.company,
        product: w.product,
        external: r.external || "",
        source,
        text: r.text.trim(),
        date: r.date || now.slice(0, 10),
        rating: r.rating ? +r.rating : undefined,
        url: r.url || "",
        collected: now,
      })),
    );
    save({ ...w, rows: combined });
    setManual("");
    setNote(
      combined.length -
        rows.length +
        " records added. Start Analysis when ready.",
    );
  }
  let filtered = rows.filter(
    (r) =>
      r.text.toLowerCase().includes(filters[0].toLowerCase()) &&
      (!filters[1] || filters[1] === r.source) &&
      (!filters[2] || filters[2] === r.a?.sentiment) &&
      (!filters[3] || r.a?.themes.some((t) => t.title === filters[3])) &&
      (!filters[4] || filters[4] === r.a?.severity) &&
      (!filters[5] || r.date === filters[5]),
  );
  function filter(i: number, v: string) {
    setFilters(filters.map((x, j) => (j === i ? v : x)));
  }
  async function ask(q: string) {
    if (!q.trim()) return;
    if (/\bprd\b/i.test(q) && plans.some((x) => x.p.status !== "Rejected")) {
      prd(plans.find((x) => x.p.status !== "Rejected")!);
      return;
    }
    let points: Point[] = [];
    if (sample) {
      let list = /churn|cancel|renew/i.test(q)
        ? churn.slice(0, 4).map((r) => ({ name: r.a!.follow, items: [r] }))
        : /feature|request/i.test(q)
          ? requests
          : /pain|problem|priorit|dissatisf|platform|adopt|quarter/i.test(q)
            ? themes
                .filter(
                  (g) =>
                    !/platform/i.test(q) ||
                    unique(g.items.map((r) => r.source)).length > 1,
                )
                .map((g) => ({
                  name: g.tag.title + " — " + g.tag.solution,
                  items: g.items,
                }))
            : [];
      points = list.slice(0, 4).map((g) => ({
        finding: g.name + " (" + g.items.length + " mentions)",
        id: g.items[0].id,
        quote: g.items[0].text,
      }));
    } else if (rows.length)
      points = await api("ask", {
        question: q,
        context: chat
          .slice(-2)
          .map((c) => c.q)
          .join(" "),
        inputs: rows.slice(0, 200).map(({ id, text }) => ({ id, text })),
      });
    setChat([{ q, points }, ...chat]);
    setQuestion("");
  }
  const jump = (i: number) => (
    <button className="link" onClick={() => go(i)}>
      View all <ArrowRight />
    </button>
  );
  let selected = groups(evidence).find((g) => g.tag.title === topic);
  const start = (
    <B
      onClick={() =>
        sample
          ? (setDraft(profile), go(8))
          : run("Starting…", () =>
              w.videos && !w.connected ? sync(w, true) : analyze(w),
            )
      }
    >
      <Sparkles />
      Start Analysis
    </B>
  );
  return (
    <div inert={busy ? true : undefined}>
      {drawer && <div className="shade" onClick={() => setDrawer(false)} />}
      <aside className={drawer ? "open" : ""}>
        <div className="brand">
          <i>
            <Activity />
          </i>
          SignalPM <b>AI</b>
        </div>
        <button className="workspace" onClick={() => setSelect(!select)}>
          <strong>{w.company[0]}</strong>
          <span>
            {w.company}
            <small>{sample ? "Demo workspace" : w.product}</small>
          </span>
          <ChevronDown />
        </button>
        {select && (
          <section className="picker">
            {all.map((x) => (
              <button key={x.id} onClick={() => switchTo(x)}>
                {x.company} · {x.product}
              </button>
            ))}
            <button
              onClick={() => {
                setDraft(profile);
                go(8);
              }}
            >
              <Plus />
              New workspace
            </button>
          </section>
        )}
        {pages.map((name, i) => {
          let Icon = icons[i];
          return (
            <div key={name}>
              {[0, 3, 6].includes(i) && (
                <h5>
                  {i === 0 ? "Workspace" : i === 3 ? "Intelligence" : "Manage"}
                </h5>
              )}
              <button
                className={page === i ? "active" : ""}
                onClick={() => go(i)}
              >
                <Icon />
                {name}
                {i === 2 && <small className="count">{rows.length}</small>}
              </button>
            </div>
          );
        })}
        <div className="bottom">
          <div className="avatar">PM</div>
          <span>
            Product Manager
            <small>{sample ? "Demo mode" : "Private workspace"}</small>
          </span>
        </div>
      </aside>
      <main>
        <header className="between">
          <div className="line">
            <button className="mobile" onClick={() => setDrawer(true)}>
              <Menu />
            </button>
            <Layers />
            {w.company}
            <ChevronRight />
            <b>{pages[page] || "New workspace"}</b>
          </div>
          <div className="line">
            {sample && (
              <span className="pill">
                <FlaskConical />
                Synthetic demo
              </span>
            )}
            <B variant="outline" onClick={() => go(5)}>
              <Sparkles className="text-blue-600" />
              Ask AI
            </B>
          </div>
        </header>
        <article>
          <div className="between heading">
            <div>
              <h1>{pages[page] || "New workspace"}</h1>
              <p>
                {page === 0
                  ? "From customer conversations to product decisions."
                  : sample
                    ? "Synthetic feedback · Precomputed insights"
                    : w.product +
                      " · " +
                      analyzed.length +
                      " of " +
                      rows.length +
                      " analyzed"}
              </p>
            </div>
            <div className="line">
              {(page === 0 || page === 3) && (
                <label className="period">
                  <CalendarDays />
                  <select
                    value={days}
                    onChange={(e) => setDays(+e.target.value)}
                  >
                    <option value={0}>All time</option>
                    {[7, 30, 90].map((n) => (
                      <option key={n} value={n}>
                        Last {n} days
                      </option>
                    ))}
                  </select>
                </label>
              )}
              {page !== 8 && start}
            </div>
          </div>
          {busy && (
            <div className="notice">
              <Activity className="animate-pulse" />
              {busy}
            </div>
          )}
          {error && <div role="alert">{error}</div>}
          {note && <div className="notice">{note}</div>}
          {page === 0 && (
            <>
              <div className="stats">
                {[
                  "Feedback analyzed",
                  "Active sources",
                  "Positive sentiment",
                  "Churn signals",
                ].map((title, i) => {
                  let Icon = [MessagesSquare, Database, Smile, TriangleAlert][
                      i
                    ],
                    color = ["#3268f6", "#8155e9", "#079e79", "#ec7043"][i];
                  return (
                    <button
                      key={title}
                      onClick={() =>
                        i === 1
                          ? go(1)
                          : show(
                              title,
                              [
                                data,
                                [],
                                data.filter(
                                  (r) => r.a?.sentiment === "Positive",
                                ),
                                churn,
                              ][i],
                            )
                      }
                    >
                      <div className="line">
                        <i style={{ color, background: color + "13" }}>
                          <Icon />
                        </i>
                        {title}
                      </div>
                      <div className="between">
                        <strong>
                          {
                            [
                              data.length,
                              unique(data.map((r) => r.source)).filter(
                                (s) => s !== "YouTube" || sample || w.connected,
                              ).length,
                              pct(sent[0].value, data.length),
                              churn.length,
                            ][i]
                          }
                        </strong>
                        <ArrowUpRight />
                      </div>
                    </button>
                  );
                })}
              </div>
              <div className="split">
                <Card
                  title="Feedback trend"
                  action={
                    <small>
                      <em />
                      Feedback volume
                    </small>
                  }
                >
                  {unique(data.map((r) => r.date)).length > 1 ? (
                    <ResponsiveContainer width="100%" height={236}>
                      <AreaChart
                        data={trend}
                        margin={{ left: -28, right: 14, top: 10 }}
                      >
                        <defs>
                          <linearGradient id="fade" x1="0" x2="0" y1="0" y2="1">
                            <stop
                              offset="0%"
                              stopColor="#3575ff"
                              stopOpacity=".28"
                            />
                            <stop
                              offset="100%"
                              stopColor="#3575ff"
                              stopOpacity=".01"
                            />
                          </linearGradient>
                        </defs>
                        <CartesianGrid vertical={false} strokeDasharray="4 4" />
                        <XAxis
                          dataKey="date"
                          minTickGap={24}
                          axisLine={false}
                          tickLine={false}
                          dy={8}
                        />
                        <YAxis
                          allowDecimals={false}
                          axisLine={false}
                          tickLine={false}
                        />
                        <Tooltip />
                        <Area
                          isAnimationActive={false}
                          type="monotone"
                          dataKey="Feedback"
                          stroke="#326bff"
                          fill="url(#fade)"
                          strokeWidth={3}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  ) : (
                    <p>Collect multiple dates to see trends.</p>
                  )}
                </Card>
                <Card title="Sentiment breakdown">
                  <div className="ring">
                    <ResponsiveContainer width="100%" height={156}>
                      <PieChart>
                        <Pie
                          isAnimationActive={false}
                          data={sent}
                          dataKey="value"
                          innerRadius={54}
                          outerRadius={74}
                          paddingAngle={3}
                          stroke="none"
                          startAngle={90}
                          endAngle={-270}
                          onClick={(_, i) =>
                            show(
                              sent[i].name,
                              data.filter(
                                (r) => r.a!.sentiment === sent[i].name,
                              ),
                            )
                          }
                        >
                          {colors.map((c) => (
                            <Cell key={c} fill={c} />
                          ))}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                    <div>
                      {data.length}
                      <small>Feedback</small>
                    </div>
                  </div>
                  {sent.map((s, i) => (
                    <button
                      className="legend"
                      key={s.name}
                      onClick={() =>
                        show(
                          s.name,
                          data.filter((r) => r.a!.sentiment === s.name),
                        )
                      }
                    >
                      <em style={{ background: colors[i] }} />
                      {s.name}
                      <span>{s.value}</span>
                      <b>{pct(s.value, data.length)}</b>
                    </button>
                  ))}
                </Card>
              </div>
            </>
          )}
          {(page === 0 || page === 3) && (
            <>
              <div className="split">
                <Card
                  title="Top pain points"
                  action={page === 0 ? jump(3) : <small>Mentions</small>}
                >
                  {themes
                    .slice(0, page ? Infinity : 5)
                    .map(({ tag, items }, i) => (
                      <button
                        className="bar"
                        key={tag.title}
                        onClick={() => show(tag.title, items, tag.title)}
                      >
                        <span>{tag.title}</span>
                        <div>
                          <div
                            style={{
                              width: pct(items.length, themes[0].items.length),
                            }}
                          />
                        </div>
                        <b>{items.length}</b>
                        <ChevronRight />
                      </button>
                    ))}
                  {!themes.length && <p>No pain points in this selection.</p>}
                </Card>
                <Card title="Feedback by source">
                  {sources
                    .map((s) => ({
                      s,
                      list: data.filter((r) => r.source === s),
                    }))
                    .sort((a, b) => b.list.length - a.list.length)
                    .map(({ s, list }, i) => (
                      <button
                        key={s}
                        className="legend source"
                        onClick={() => show(s, list)}
                      >
                        <em style={{ background: palette[i % 6] }} />
                        {s}
                        <span>{list.length}</span>
                        <b>{pct(list.length, data.length)}</b>
                      </button>
                    ))}
                </Card>
              </div>
              <div className="split">
                <Card title="Most requested features">
                  {requests.map(({ name, items }) => (
                    <button
                      key={name}
                      className="legend source"
                      onClick={() => show(name, items)}
                    >
                      {name}
                      <span>{items.length} mentions</span>
                      <ChevronRight />
                    </button>
                  ))}
                  {!requests.length && "No requests yet."}
                </Card>
                <Card title="Potential churn">
                  <p>Signals for review, not probabilities.</p>
                  {churn.slice(0, 4).map((r) => (
                    <button
                      key={r.id}
                      className="legend source"
                      onClick={() => show("Churn signal", [r])}
                    >
                      {r.a!.churn}
                      <span>{r.a!.severity}</span>
                    </button>
                  ))}
                  <button
                    className="link mt-3"
                    onClick={() => show("Churn signals", churn)}
                  >
                    Review all {churn.length} <ArrowRight />
                  </button>
                </Card>
              </div>
            </>
          )}
          {page === 1 && (
            <>
              <Card
                title="YouTube comments"
                action={
                  <span className="pill">
                    {sample
                      ? "Synthetic only"
                      : w.error
                        ? "Sync failed"
                        : w.connected
                          ? "Connected"
                          : "Disconnected"}
                  </span>
                }
              >
                {sample ? (
                  <p>Create a workspace to connect real sources.</p>
                ) : (
                  <>
                    <p>
                      {config.youtube
                        ? "Server key configured"
                        : "YouTube API key required on server"}{" "}
                      · Latest 50 comments per video · Up to five videos
                    </p>
                    <textarea
                      value={w.videos}
                      placeholder="YouTube URLs, one per line"
                      onChange={(e) =>
                        save({
                          ...w,
                          videos: e.target.value,
                          connected: "",
                          error: "",
                        })
                      }
                    />
                    <div className="line">
                      <B
                        onClick={() =>
                          run("Collecting comments…", () => sync(w))
                        }
                      >
                        Sync Now
                      </B>
                      <B
                        variant="outline"
                        onClick={() =>
                          save({ ...w, connected: "", videos: "", error: "" })
                        }
                      >
                        Disconnect
                      </B>
                    </div>
                  </>
                )}
                <p className="mt-3">
                  {rows.filter((r) => r.source === "YouTube").length} records ·
                  Last sync {w.last ? new Date(w.last).toLocaleString() : "—"}
                </p>
                {w.error && <div role="alert">{w.error}</div>}
              </Card>
              {!sample && (
                <div className="split">
                  <Card title="Manual entry">
                    <textarea
                      placeholder="Paste authorized, de-identified feedback"
                      value={manual}
                      onChange={(e) => setManual(e.target.value)}
                    />
                    <B
                      onClick={() =>
                        run("Saving…", async () =>
                          add([{ text: manual }], "Manual"),
                        )
                      }
                    >
                      Add feedback
                    </B>
                  </Card>
                  <Card title="Upload CSV">
                    <a download href="/sample.csv">
                      Download sample CSV
                    </a>
                    <input
                      type="file"
                      accept=".csv"
                      onChange={(e) => {
                        let f = e.target.files?.[0];
                        e.target.value = "";
                        if (f)
                          run("Importing…", async () => {
                            if (f.size > 1500000) throw Error("1.5 MB maximum");
                            let parsed = Papa.parse<Record<string, string>>(
                              await f.text(),
                              { header: true, skipEmptyLines: true },
                            );
                            if (parsed.errors.length)
                              throw Error("Invalid CSV");
                            add(parsed.data, "CSV");
                          });
                      }}
                    />
                  </Card>
                </div>
              )}
              <Card title="Connector library">
                {[
                  "Reddit",
                  "Google Play",
                  "App Store",
                  "G2",
                  "Zendesk",
                  "Intercom",
                  "Slack",
                ].map((s) => (
                  <div key={s} className="between row">
                    {s}
                    <small>
                      {sample
                        ? rows.filter((r) => r.source === s).length +
                          " synthetic · "
                        : ""}
                      Coming Soon
                    </small>
                  </div>
                ))}
              </Card>
            </>
          )}
          {page === 2 && (
            <Card
              title={filtered.length + " records · " + w.product}
              action={
                <B
                  variant="outline"
                  disabled={
                    !filtered.some((r) => sample || r.source !== "YouTube")
                  }
                  onClick={() =>
                    download(
                      "feedback.csv",
                      Papa.unparse(
                        filtered
                          .filter((r) => sample || r.source !== "YouTube")
                          .map(({ a, ...r }) => ({
                            ...r,
                            sentiment: a?.sentiment || "",
                          })),
                        { escapeFormulae: true },
                      ),
                    )
                  }
                >
                  <Download />
                  Export CSV
                </B>
              }
            >
              <div className="filters">
                <input
                  placeholder="Search feedback"
                  value={filters[0]}
                  onChange={(e) => filter(0, e.target.value)}
                />
                {[
                  sources,
                  sentiments,
                  groups(analyzed).map((g) => g.tag.title),
                  ["High", "Medium", "Low"],
                ].map((opts, i) => (
                  <select
                    key={i}
                    value={filters[i + 1]}
                    onChange={(e) => filter(i + 1, e.target.value)}
                  >
                    <option value="">
                      {["Source", "Sentiment", "Pain point", "Severity"][i]}
                    </option>
                    {opts.map((o) => (
                      <option key={o}>{o}</option>
                    ))}
                  </select>
                ))}
                <input
                  type="date"
                  value={filters[5]}
                  onChange={(e) => filter(5, e.target.value)}
                />
              </div>
              {filtered.map((r) => (
                <button
                  className="record row"
                  key={r.id}
                  onClick={() => show("Original feedback", [r])}
                >
                  <span>{r.text}</span>
                  <small>{r.source}</small>
                  <b
                    style={{
                      color: colors[sentiments.indexOf(r.a?.sentiment || "")],
                    }}
                  >
                    {r.a?.sentiment || "Pending"}
                  </b>
                  <small>{r.date}</small>
                </button>
              ))}
            </Card>
          )}

          {page === 4 && (
            <>
              <p>
                RICE estimates · Reach defaults to mentions. Confidence in %,
                effort in person-months. Highest scores first.
              </p>
              <div className="board">
                {["Now", "Next", "Later"].map((l) => (
                  <div key={l}>
                    <h2>{l}</h2>
                    {plans
                      .filter((x) => x.p.lane === l)
                      .map((item) => {
                        let { tag: t, items, p } = item;
                        let update = (changes: Partial<Plan>) =>
                          plan(t.title, { ...p, ...changes });
                        return (
                          <section key={t.title}>
                            <span className="pill">RICE {score(p)}</span>
                            <h2 className="my-3">{t.feature}</h2>
                            <p>{t.problem}</p>
                            <button
                              className="link my-2"
                              onClick={() => show(t.title, items, t.title)}
                            >
                              {items.length} mentions <ArrowRight />
                            </button>
                            <p>{t.solution}</p>
                            <p className="my-2">Hypothesis · {t.impact}</p>
                            <p>Metric · {t.metric}</p>
                            <div className="form">
                              {(
                                [
                                  "reach",
                                  "impact",
                                  "confidence",
                                  "effort",
                                ] as const
                              ).map((k) => (
                                <label key={k}>
                                  {k}
                                  <input
                                    type="number"
                                    step="any"
                                    value={p[k]}
                                    onChange={(e) =>
                                      update({
                                        [k]: Math.min(
                                          k === "confidence" ? 100 : 1000000,
                                          Math.max(
                                            k === "effort" ? 0.1 : 0,
                                            +e.target.value,
                                          ),
                                        ),
                                      })
                                    }
                                  />
                                </label>
                              ))}
                              <select
                                value={p.lane}
                                onChange={(e) =>
                                  update({ lane: e.target.value })
                                }
                              >
                                {["Now", "Next", "Later"].map((s) => (
                                  <option key={s}>{s}</option>
                                ))}
                              </select>
                              <select
                                value={p.status}
                                onChange={(e) =>
                                  update({ status: e.target.value })
                                }
                              >
                                {["Proposed", "Approved", "Rejected"].map(
                                  (s) => (
                                    <option key={s}>{s}</option>
                                  ),
                                )}
                              </select>
                            </div>
                            <B variant="outline" onClick={() => prd(item)}>
                              Generate / edit PRD
                            </B>
                          </section>
                        );
                      })}
                  </div>
                ))}
              </div>
              {!plans.length && "Requires two mentions of the same problem."}
            </>
          )}
          {page === 5 && (
            <Card
              title={
                sample
                  ? "Explore precomputed demo answers"
                  : "Ask Gemini · First 200 records"
              }
            >
              <form
                className="line"
                onSubmit={(e) => {
                  e.preventDefault();
                  run("Checking evidence…", () => ask(question));
                }}
              >
                <input
                  placeholder="Ask about customer feedback…"
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                />
                <B>Ask</B>
              </form>
              <div className="filters">
                {[
                  "Top pain points",
                  "Feature requests",
                  "Churn risks",
                  "Problems across platforms",
                  "Generate a PRD",
                ].map((q) => (
                  <B
                    key={q}
                    variant="outline"
                    onClick={() => run("Checking evidence…", () => ask(q))}
                  >
                    {q}
                  </B>
                ))}
              </div>
              {chat.map(({ q, points }, i) => (
                <div className="row" key={i}>
                  <h2>{q}</h2>
                  {!points.length &&
                    "Insufficient evidence to answer this question."}
                  {points.map((p, j) => (
                    <div key={j} className="my-4">
                      {p.finding}
                      <p>“{p.quote}”</p>
                      <button
                        className="link"
                        onClick={() =>
                          show(
                            "Evidence",
                            rows.filter((r) => r.id === p.id),
                          )
                        }
                      >
                        Source {j + 1} <ArrowUpRight />
                      </button>
                    </div>
                  ))}
                </div>
              ))}
            </Card>
          )}
          {page === 6 && (
            <Card
              title="30 labeled synthetic cases"
              action={
                <B
                  onClick={() =>
                    run("Evaluating Gemini…", async () => {
                      setResults({});
                      setResults(
                        evaluate(
                          await api("evaluate", {
                            inputs: cases.map(({ id, text }) => ({ id, text })),
                            context:
                              "evaluation mode: exactly one theme from Alerts, ERP, Accuracy, Dashboard, Onboarding, Explainability",
                          }),
                        ),
                      );
                    })
                  }
                >
                  Run Evaluations
                </B>
              }
            >
              <p>
                Gemini key required. Unsupported claims check covers mislabeled
                or unquoted themes only. Scores apply to validated responses.
              </p>
              {[
                "Theme accuracy",
                "Sentiment accuracy",
                "Churn precision",
                "Churn recall",
                "Churn F1",
                "Citation validity",
                "Quote authenticity",
                "Count accuracy",
                "Unsupported theme claims (count)",
              ].map((s, i) => (
                <div className="between row" key={s}>
                  {s}
                  <small>
                    Target{" "}
                    {
                      [
                        "90%",
                        "90%",
                        "—",
                        "—",
                        "85%",
                        "100%",
                        "100%",
                        "100%",
                        "0",
                      ][i]
                    }{" "}
                    · Actual{" "}
                    {results[s] == null
                      ? "Not run"
                      : i === 8
                        ? results[s]
                        : pct(results[s], 1)}
                  </small>
                </div>
              ))}
            </Card>
          )}
          {page === 7 && (
            <>
              <Card title="Private access">
                <p>
                  Browser storage ·{" "}
                  {config.cloud
                    ? "Supabase enabled"
                    : "Supabase not configured"}{" "}
                  · Gemini {config.ai ? "configured" : "not configured"} ·
                  YouTube {config.youtube ? "configured" : "not configured"}
                </p>
                {config.locked && (
                  <>
                    <input
                      type="password"
                      placeholder="Server access code"
                      value={code}
                      onChange={(e) => setCode(e.target.value)}
                    />
                    <B
                      onClick={() =>
                        run("Verifying…", async () => {
                          await api("unlock");
                          setConfig({ ...config, locked: false });
                          restore();
                          setNote("Private access enabled.");
                        })
                      }
                    >
                      Unlock private access
                    </B>
                  </>
                )}
                {config.cloud && !config.locked && (
                  <div className="line">
                    <B
                      disabled={sample}
                      onClick={() =>
                        run("Saving…", async () => {
                          await api("save", { workspace: w });
                          setNote("Snapshot saved.");
                        })
                      }
                    >
                      Save snapshot
                    </B>
                    <B
                      variant="outline"
                      onClick={() =>
                        run("Loading…", async () => {
                          let list: Workspace[] = await api("load");
                          let next = [
                            ...all.filter(
                              (x) => !list.some((y) => x.id === y.id),
                            ),
                            ...list,
                          ];
                          localStorage.setItem(
                            "signal-v1",
                            JSON.stringify(next),
                          );
                          setAll(next);
                          setNote(list.length + " snapshots restored.");
                        })
                      }
                    >
                      Restore snapshots
                    </B>
                  </div>
                )}
              </Card>
              <Card title="Workspace">
                <p>
                  {w.company} · {w.product}
                </p>
                <p>{w.keywords}</p>
                <div className="filters">
                  <B
                    onClick={() => {
                      setDraft(profile);
                      go(8);
                    }}
                  >
                    New workspace
                  </B>
                  {!sample && (
                    <B
                      variant="outline"
                      onClick={() => {
                        setDraft(
                          Object.fromEntries(
                            Object.keys(profile).map((k) => [
                              k,
                              w[k as keyof typeof profile],
                            ]),
                          ) as typeof profile,
                        );
                        go(9);
                      }}
                    >
                      Edit workspace
                    </B>
                  )}
                </div>
              </Card>
            </>
          )}
          {page >= 8 && (
            <Card title="Product details">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!draft.product.trim() || !draft.company.trim())
                    return setError("Provide company and product names.");
                  let x: Workspace =
                    page === 9
                      ? {
                          ...w,
                          ...draft,
                          connected:
                            draft.videos === w.videos ? w.connected : "",
                          rows: rows.map((r) => ({
                            ...r,
                            company: draft.company,
                            product: draft.product,
                          })),
                        }
                      : {
                          ...draft,
                          id: crypto.randomUUID(),
                          rows: [],
                          plans: {},
                        };
                  save(x);
                  switchTo(x);
                  go(1);
                  if (x.videos && page === 8)
                    run("Collecting…", () => sync(x, true));
                }}
              >
                <div className="form">
                  {(Object.keys(profile) as (keyof typeof profile)[]).map(
                    (k, i) => (
                      <label key={k}>
                        {fields[i]}
                        {i === 7 ? (
                          <textarea
                            value={draft[k]}
                            onChange={(e) =>
                              setDraft({ ...draft, [k]: e.target.value })
                            }
                          />
                        ) : (
                          <input
                            required={i < 2}
                            type={[2, 5, 6].includes(i) ? "url" : "text"}
                            value={draft[k]}
                            maxLength={300}
                            onChange={(e) =>
                              setDraft({ ...draft, [k]: e.target.value })
                            }
                          />
                        )}
                      </label>
                    ),
                  )}
                </div>
                <p>
                  Only YouTube URLs trigger collection. Other URLs are saved for
                  reference. Use authorized data only. Analysis sends redacted
                  text to Gemini.
                </p>
                <B className="mt-4">
                  {page === 9
                    ? "Save changes"
                    : draft.videos
                      ? "Start Analysis"
                      : "Create workspace"}
                </B>
              </form>
            </Card>
          )}
          {sample && (
            <footer>
              Synthetic Nexora AI data · Precomputed demo insights · No live
              connections
            </footer>
          )}
        </article>
      </main>
      {modal && (
        <div className="shade" onClick={() => setModal("")}>
          <section
            className="modal"
            role="dialog"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="between mb-4">
              <h2>{modal}</h2>
              <button aria-label="Close" onClick={() => setModal("")}>
                <X />
              </button>
            </div>
            {modal === "Edit PRD" ? (
              <>
                <textarea
                  className="document"
                  value={doc}
                  onChange={(e) => setDoc(e.target.value)}
                />
                <div className="line">
                  <B
                    onClick={() => {
                      plan(editing, {
                        ...plans.find((x) => x.tag.title === editing)!.p,
                        doc,
                      });
                      setModal("");
                    }}
                  >
                    Save PRD
                  </B>
                  <B
                    variant="outline"
                    onClick={() => download("requirements.md", doc)}
                  >
                    Markdown
                  </B>
                </div>
              </>
            ) : (
              <>
                {selected && (
                  <>
                    <b>
                      {evidence.length} mentions ·{" "}
                      {pct(
                        evidence.length,
                        page === 4 ? analyzed.length : data.length,
                      )}{" "}
                      ·{" "}
                      {["High", "Medium", "Low"].find((s) =>
                        evidence.some((r) => r.a?.severity === s),
                      )}{" "}
                      severity
                    </b>
                    <p>{selected.tag.problem}</p>
                    <div className="notice">{selected.tag.solution}</div>
                  </>
                )}
                {evidence.map((r) => (
                  <div key={r.id} className="row">
                    <small>
                      {r.source} · {r.date} · {r.a?.sentiment} {r.a?.stage}{" "}
                      {r.a?.severity} {r.rating && r.rating + "/5"}
                    </small>
                    <div className="my-2">“{r.text}”</div>
                    {r.a?.churn && (
                      <p>
                        Signal · {r.a.churn} {r.a.follow}
                      </p>
                    )}
                    {safeUrl(r.url) ? (
                      <a target="_blank" rel="noreferrer" href={safeUrl(r.url)}>
                        Open original ↗
                      </a>
                    ) : (
                      <small>{r.id}</small>
                    )}
                  </div>
                ))}
                {!evidence.length && "No matching evidence."}
              </>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
