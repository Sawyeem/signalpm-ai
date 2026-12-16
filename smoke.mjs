import { chromium } from "playwright-core";
import assert from "node:assert/strict";
let browser = await chromium.launch({ channel: "msedge", headless: true });
try {
  let p = await browser.newPage();
  p.setDefaultTimeout(6000);
  let errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.goto(process.argv[2] || "http://localhost:3000");
  let click = (s) =>
    p
      .getByText(s, { exact: s !== "Feedback Inbox" })
      .first()
      .click();
  await p.waitForTimeout(1300);
  await p.screenshot({ path: ".browser.png" });
  await click("False-positive alerts");
  await p.getByRole("dialog").waitFor();
  await p.getByLabel("Close").click();
  await click("Product Roadmap");
  await click("Generate / edit PRD");
  assert.match(await p.locator("textarea").inputValue(), /Customer evidence/);
  await click("Save PRD");
  await click("Ask AI");
  await click("Top pain points");
  await click("Source 1");
  await p.getByLabel("Close").click();
  await click("Start Analysis");
  await p.getByLabel("Company name").fill("Test");
  await p.getByLabel("Product name").fill("Tool");
  await click("Create workspace");
  await p.getByPlaceholder(/Paste/).fill("Import takes forever");
  await click("Add feedback");
  await p.locator("input[type=file]").setInputFiles("public/sample.csv");
  await p.getByText(/2 records added/).waitFor();
  await click("Feedback Inbox");
  assert.equal(await p.locator(".record").count(), 3);
  await p.reload();
  await p.locator(".workspace").click();
  await p.locator(".picker button").filter({ hasText: "Test" }).click();
  await click("Data Sources");
  await p.route("**/api", async (route) => {
    let { op, inputs } = route.request().postDataJSON();
    if (op === "youtube")
      return route.fulfill({
        json: [
          {
            id: "vid",
            external: "xyz",
            source: "YouTube",
            url: "https://youtu.be/ABCDE123456",
            date: "2026-11-01",
            text: "Slow imports",
          },
        ],
      });
    if (op === "analyze")
      return route.fulfill({
        json: inputs.map((r) => ({
          id: r.id,
          sentiment: "Negative",
          severity: "High",
          themes: [
            {
              title: "Speed",
              quote: r.text,
              problem: "Slow",
              feature: "Accelerate",
              solution: "Cache",
              impact: "Speed",
              metric: "Latency",
            },
          ],
        })),
      });
    return route.continue();
  });
  await p.getByPlaceholder(/YouTube/).fill("https://youtu.be/ABCDE123456");
  await click("Sync Now");
  await p.getByText(/1 new comments/).waitFor();
  await click("Sync Now");
  await p.getByText(/0 new comments/).waitFor();
  await click("Start Analysis");
  await click("Speed");
  await p.getByText("Slow imports", { exact: false }).waitFor();
  await p.getByLabel("Close").click();
  await click("Product Roadmap");
  await p.getByText("Accelerate").waitFor();
  await p.setViewportSize({ width: 390, height: 844 });
  assert.ok(
    await p.evaluate(() => document.documentElement.scrollWidth <= 390),
  );
  assert.deepEqual(errors, []);
  console.log("Passed browser workflow including mocked provider responses");
} finally {
  await browser.close();
}
