const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  const errors = [];
  const outside = [];
  page.on('console', msg => { if (msg.type() === 'error') errors.push('console: ' + msg.text()); });
  page.on('pageerror', err => errors.push('pageerror: ' + err.message));
  page.on('request', req => {
    const u = new URL(req.url());
    if (!['127.0.0.1', 'localhost'].includes(u.hostname)) outside.push(req.url());
  });
  await page.route('**/*', route => {
    const u = new URL(route.request().url());
    if (['127.0.0.1', 'localhost'].includes(u.hostname)) route.continue();
    else route.abort();
  });

  const base = 'http://127.0.0.1:4173';
  await page.goto(base, { waitUntil: 'load' });
  await page.waitForSelector('#tabs button');
  if (!(await page.locator('#mainSim').isVisible())) throw new Error('Main simulator view did not render');

  // Open every tab, including dynamically registered modules.
  const tabButtons = page.locator('#tabs button');
  const count = await tabButtons.count();
  const names = [];
  for (let i = 0; i < count; i++) {
    const b = tabButtons.nth(i);
    const name = (await b.innerText()).trim();
    names.push(name);
    await b.click();
    if (name !== 'シミュレーション' && !(await page.locator('[id^="tab_"]:visible').count())) {
      throw new Error('Tab did not become visible: ' + name);
    }
  }
  await page.locator('#tabs button').filter({ hasText: '意識' }).click();
  if (!(await page.locator('#tab_mind').innerText()).includes('注意・作業記憶')) throw new Error('Attention / working-memory panel missing');
  await page.evaluate(() => attentionInterrupt('テスト割り込み', 'interrupt'));
  await page.evaluate(() => render());
  if (!(await page.locator('#tab_mind').innerText()).includes('テスト割り込み')) throw new Error('Interrupt was not recorded');
  await page.locator('#tabs button').first().click();

  // Drive time through the visible +8-hour UI action, not internal test hooks.
  const advanceButton = page.locator('#actions button').filter({ hasText: '+8時間' }).first();
  for (let day = 0; day < 42; day++) await advanceButton.click();
  const clock = await page.locator('#clock').innerText();
  if (!clock.includes('Day 15')) throw new Error('Expected 14 simulated days to elapse; clock is: ' + clock);

  await page.getByRole('button', { name: 'セーブ' }).click();
  await page.getByRole('button', { name: 'ロード' }).click();

  // Check the previous save schema: optional/new fields must be defaulted, not crash.
  const legacy = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await legacy.addInitScript(() => localStorage.setItem('hmbs_v3', JSON.stringify({
    min: 1500, mood: 61, log: [], mem: [], traits: { impulsive: 0.4, sociable: 0.5, diligent: 0.5 }
  })));
  legacy.on('pageerror', err => errors.push('legacy pageerror: ' + err.message));
  legacy.on('console', msg => { if (msg.type() === 'error') errors.push('legacy console: ' + msg.text()); });
  await legacy.goto(base, { waitUntil: 'load' });
  if (!(await legacy.locator('#clock').innerText()).includes('Day 2')) throw new Error('Legacy save did not load expected day');
  // Partial extension saves must also recover nested defaults, on startup and on explicit load.
  const repaired = await legacy.evaluate(() => {
    localStorage.setItem(SAVE_KEY, JSON.stringify({min: 1500, mood: 0, custom: 123,
      ph: {core: 36.7}, nm: {ne: 41, band: {d: 4}}, ic: {q: null, T: {}},
      attention: {items: null}, ac: {h: [0, null, 2]}, traits: {diligent: 0}, hypo: {load: 17}}));
    if (!load()) return false;
    const ok = S.mood === 0 && S.custom === 123 && S.traits.diligent === 0 &&
      S.ph.core === 36.7 && Number.isFinite(S.ph.inflam) && S.nm.ne === 41 &&
      S.nm.band.d === 4 && Number.isFinite(S.nm.band.a) &&
      Number.isFinite(S.ic.q.h) && Array.isArray(S.ic.T) && Array.isArray(S.attention.items) &&
      S.ac.h.length === 8 && S.ac.h[1] === 0 && S.ac.h[2] === 2 &&
      S.hypo.load === 17 && Number.isFinite(S.hypo.crh);
    advance(5, false); render();
    return ok && window.__hmbs.bad().length === 0;
  });
  if (!repaired) throw new Error('Partial save shapes or values were not restored');
  await legacy.close();

  if (outside.length) throw new Error('Unexpected external requests: ' + outside.join(', '));
  if (errors.length) throw new Error('Browser errors (' + errors.length + '):\\n' + errors.join('\\n'));
  console.log('PASS: mobile viewport; tabs opened (' + names.join(', ') + '); 14 simulated days; save/load; legacy save; no console errors; no external requests.');
  await browser.close();
})().catch(err => { console.error(err); process.exit(1); });
