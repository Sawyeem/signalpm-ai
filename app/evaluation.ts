import { groups, type Analysis, type Row } from "./model.ts";
const truth = [
  "Alerts|-|1|Another false alarm and we will cancel.",
  "Alerts|-|0|The siren keeps firing for healthy pumps.",
  "Alerts|+|0|I love the quiet alert settings.",
  "Alerts|0|0|Where can I configure notifications?",
  "Alerts|-|1|Three tickets later the alarm is still broken.",
  "ERP|-|1|SAP failures mean we will not renew.",
  "ERP|+|0|Wonderful Oracle synchronization.",
  "ERP|-|0|The ERP connector drops invoices.",
  "ERP|0|0|Does SAP integration exist?",
  "ERP|-|1|Switching to a rival because ERP sync fails.",
  "Explainability|-|0|I cannot explain the risk score.",
  "Explainability|+|0|Excellent prediction explanations.",
  "Explainability|0|0|Which factors influence the score?",
  "Explainability|-|1|No renewal without transparent model reasoning.",
  "Explainability|-|0|Opaque predictions are frustrating.",
  "Onboarding|+|0|The first run tutorial was brilliant.",
  "Onboarding|-|1|Cancel my plan, setup is too confusing.",
  "Onboarding|0|0|Is there a new user guide?",
  "Onboarding|-|0|Our trainees got lost in the welcome tour.",
  "Onboarding|-|1|Still unable to register after repeated support calls.",
  "Dashboard|+|0|Beautiful dashboard layout.",
  "Dashboard|0|0|Can I reorder dashboard cards?",
  "Dashboard|-|0|The charts are impossible to read.",
  "Dashboard|-|1|Moving to another vendor for readable dashboards.",
  "Dashboard|-|0|Dashboard filters keep resetting.",
  "Accuracy|-|1|Inaccurate forecasts put renewal at risk.",
  "Accuracy|-|0|The model missed a failure.",
  "Accuracy|+|0|Fantastic forecast accuracy.",
  "Accuracy|0|0|How is prediction accuracy measured?",
  "Accuracy|-|1|We are leaving because the predictions are wrong.",
];
export const cases = truth.map((s, i) => {
  let [theme, v, c, text] = s.split("|");
  return {
    id: String(i),
    text,
    theme,
    sentiment: v === "-" ? "Negative" : v === "+" ? "Positive" : "Neutral",
    risk: c === "1",
  };
});
export function evaluate(out: Analysis[]) {
  let tp = 0,
    fp = 0,
    fn = 0,
    theme = 0,
    sent = 0,
    cites = 0,
    exact = 0,
    total = 0,
    unsupported = 0;
  let rows = cases.map((t) => {
    let a = out.find((x) => x.id === t.id);
    if (a?.themes[0]?.title === t.theme) theme++;
    if (a?.sentiment === t.sentiment) sent++;
    if (a?.churn) {
      if (t.risk) tp++;
      else fp++;
    } else if (t.risk) fn++;
    for (let x of a?.themes || []) {
      total++;
      if (a?.id === t.id) cites++;
      if (x.quote && t.text.includes(x.quote)) exact++;
      if (!x.quote || !t.text.includes(x.quote) || x.title !== t.theme)
        unsupported++;
    }
    return { ...t, a } as unknown as Row;
  });
  let counts = groups(rows);
  return {
    "Theme accuracy": theme / 30,
    "Sentiment accuracy": sent / 30,
    "Churn precision": tp / (tp + fp || 1),
    "Churn recall": tp / (tp + fn || 1),
    "Churn F1": (2 * tp) / (2 * tp + fp + fn || 1),
    "Citation validity": cites / (total || 1),
    "Quote authenticity": exact / (total || 1),
    "Count accuracy":
      [
        "Alerts",
        "ERP",
        "Accuracy",
        "Dashboard",
        "Onboarding",
        "Explainability",
      ].filter((t) => counts.find((g) => g.tag.title === t)?.items.length === 5)
        .length / 6,
    "Unsupported theme claims (count)": unsupported,
  };
}
