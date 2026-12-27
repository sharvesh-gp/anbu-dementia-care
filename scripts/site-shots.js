// Screenshots of the real local app for the project website and video.
// playwright-cli -s=app run-code --filename=scripts/site-shots.js   (mobile session, app on :3000)
async (page) => {
  const out = process.env.SHOTS_OUT || "site/assets/shots";  // override with SHOTS_OUT; relative to the anbu/ working dir
  const hide = async () => page.addStyleTag({ content: "nextjs-portal{display:none!important}" });
  const shot = async (name) => { await hide(); await page.waitForTimeout(700); await page.screenshot({ path: `${out}/${name}.png` }); };
  const lang = async (l) => { await page.evaluate((x) => localStorage.setItem("anbu.lang", x), l); };

  await page.goto("http://localhost:3000/");
  await lang("en");
  await page.reload();
  await shot("landing-en");
  if (await page.getByRole("tab", { name: "Sign in" }).count()) {
    await page.getByRole("tab", { name: "Sign in" }).click();
    await page.fill("#email", "demo@anbu.example");
    await page.fill("#password", "anbu-demo-2026");
    await page.locator("form button[type=submit], form button").last().click();
    await page.waitForURL(/today|onboarding/, { timeout: 20000 });
  }
  for (const [path, name] of [["/today", "today-en"], ["/bee", "bee-en"], ["/circle", "family-day-en"], ["/how-it-works", "how-it-works-en"]]) {
    await page.goto(`http://localhost:3000${path}`);
    await page.waitForLoadState("networkidle");
    await shot(name);
  }
  // Ask Anbu, English then Tamil
  for (const [l, q, name] of [["en", "When is Ravi coming?", "ask-en"], ["ta", "ரவி எப்போ வருவான்?", "ask-ta"], ["en", "Should I take my BP tablet now?", "ask-medicine-en"]]) {
    await lang(l);
    await page.goto("http://localhost:3000/ask");
    await page.waitForLoadState("networkidle");
    await page.locator("input.input").fill(q);
    await page.locator("form button.btn-primary").click();
    await page.waitForTimeout(6000);
    await shot(name);
  }
  // Practice: a harmful reply, then a good one (graded by the Reply coach agent)
  await lang("en");
  for (const [reply, name] of [["I told you ten times, Grandpa isn't coming. Don't you remember?", "practice-try-again-en"], ["You miss Grandpa, don't you? Come, let's look at his photo together.", "practice-good-en"]]) {
    await page.goto("http://localhost:3000/practice/asks-for-appa");
    await page.waitForLoadState("networkidle");
    const summary = page.locator("summary");
    if (await summary.count()) await summary.first().click();
    await page.locator("textarea").fill(reply);
    await page.locator("textarea ~ button.btn-primary, textarea + button").first().click();
    await page.waitForTimeout(6000);
    await shot(name);
  }
  return "ok";
}
