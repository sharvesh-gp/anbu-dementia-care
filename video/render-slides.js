async (page) => {
  const out = process.env.SLIDES_OUT || "video/slides";  // override with SLIDES_OUT; relative to the anbu/ working dir
  await page.setViewportSize({ width: 1920, height: 1080 });
  const list = ["story","number","title","bee",
    "demo:ask-en:ask-en-1","demo:ask-en:ask-en-2","demo:ask-en:ask-en-3",
    "demo:ask-ta:ask-ta-2","demo:ask-ta:ask-ta-3",
    "demo:ask-medicine:ask-medicine-3","demo:ask-unknown:ask-unknown-3",
    "demo:family:family-1","demo:family:family-2","demo:bee:bee-2",
    "demo:practice-bad:practice-0","demo:practice-bad:practice-bad-1","demo:practice-bad:practice-bad-2",
    "demo:practice-good:practice-good-1","demo:practice-good:practice-good-2","demo:practice-good:practice-good-3",
    "agents","arch","aws-arch","trust","close"];
  for (const id of list) {
    await page.goto("about:blank");
    await page.goto(`http://localhost:8766/video/slides.html#${id}`);
    await page.waitForLoadState("networkidle");
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(400);
    await page.screenshot({ path: `${out}/${id.replace(/:/g, "_")}.png` });
  }
  return list.length;
}
