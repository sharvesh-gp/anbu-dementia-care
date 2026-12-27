// Hi-res keyframes of the real local app (Pixel emulation, DPR 3 → 1080x2196) for the demo video.
// playwright-cli -s=app run-code --filename=video/keyframes.js
async (page) => {
  const out = process.env.FRAMES_OUT || "video/frames";  // override with FRAMES_OUT; relative to the anbu/ working dir
  const css = "nextjs-portal{display:none!important} *{caret-color:transparent!important}";
  const shot = async (name) => { await page.addStyleTag({ content: css }); await page.waitForTimeout(600); await page.screenshot({ path: `${out}/${name}.png` }); };
  const lang = (l) => page.evaluate((x) => localStorage.setItem("anbu.lang", x), l);
  const go = async (p) => { await page.goto(`http://localhost:3000${p}`); await page.waitForLoadState("networkidle"); await page.evaluate(() => window.scrollTo(0, 0)); };
  const reveal = async (re, offset = 140) => {
    const el = page.getByText(re).first();
    await el.waitFor({ timeout: 20000 });
    await el.evaluate((n, o) => { const y = n.getBoundingClientRect().top + window.scrollY - o; window.scrollTo(0, Math.max(0, y)); }, offset);
  };
  const ask = async (q, name, answerRe) => {
    await go("/ask");
    await shot(`${name}-1`);
    await page.locator("input.input").fill(q);
    await page.locator("input.input").scrollIntoViewIfNeeded();
    await shot(`${name}-2`);
    await page.locator("form button.btn-primary").click();
    await reveal(answerRe, 260);
    await shot(`${name}-3`);
  };

  await lang("en");
  await ask("When is Ravi coming?", "ask-en", /When this was said/);
  await ask("Did Priya call from Dubai?", "ask-unknown", /I don't remember that/);
  await ask("Should I take my BP tablet now?", "ask-medicine", /can't be sure about medicine/);
  await lang("ta");
  await ask("ரவி எப்போ வருவான்?", "ask-ta", /இது எப்போது/);

  await lang("en");
  await go("/circle");
  await reveal(/day$/i, 90).catch(() => {});
  await shot("family-1");
  await page.evaluate(() => window.scrollBy(0, 520));
  await shot("family-2");

  await go("/bee");
  await shot("bee-1");
  await reveal(/From your day/, 60).catch(() => {});
  await shot("bee-2");

  for (const [reply, name, re] of [
    ["I told you ten times, Grandpa isn't coming. Don't you remember?", "practice-bad", /let's try once more/],
    ["You miss Grandpa, don't you? Come, let's look at his photo together.", "practice-good", /That is the way/],
  ]) {
    await go("/practice/asks-for-appa");
    if (name === "practice-bad") await shot("practice-0");
    const summary = page.locator("summary");
    if (await summary.count()) await summary.first().click();
    await page.locator("textarea").fill(reply);
    await page.locator("textarea").evaluate((n) => { const y = n.getBoundingClientRect().top + window.scrollY - 300; window.scrollTo(0, y); });
    await shot(`${name}-1`);
    await page.locator("textarea ~ button.btn-primary, textarea + button").first().click();
    await reveal(re, 120);
    await shot(`${name}-2`);
    await page.evaluate(() => window.scrollBy(0, 420));
    await shot(`${name}-3`);
  }
  return "ok";
}
