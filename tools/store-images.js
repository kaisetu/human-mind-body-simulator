#!/usr/bin/env node
/*
  共有カードと itch.io 用の画像を、ゲームの実際の画面から作り直す（Playwright。乱数は固定するので毎回同じ絵になる）。
  画面の見た目が大きく変わったときだけ使う。作ったら画像を開いて確かめてからコミットする。

  作るもの（store/）:
    og-1200x630.jpg      SNS に URL を貼ったときのカード（index.html の og:image）
    cover-630x500.png    itch.io のカバー画像
    screen-1-sim.png 〜 screen-5-data.png   itch.io のスクリーンショット（1280×800）

  使い方:
    node tools/store-images.js [--seed=3] [--out=store]
*/
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');

const args = {};
process.argv.slice(2).forEach(a => { const m = a.match(/^--([^=]+)(?:=(.*))?$/); if (m) args[m[1]] = m[2] === undefined ? true : m[2]; });
const seed = Number(args.seed || 3);
const root = path.resolve(__dirname, '..');
const out = path.resolve(root, String(args.out || 'store'));
const url = 'file://' + path.join(root, 'index.html');

const seeded = sd => { let s = sd >>> 0; Math.random = function () { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };

/* go on in autonomous mode until a moment that matches (or the limit) */
async function until(page, test, limit) {
  return page.evaluate(([src, lim]) => {
    const ok = new Function('return (' + src + ')()');
    S.auto = true;
    for (let i = 0; i < lim && !ok(); i++) advance(5, true);
    for (let i = 0; i < 12; i++) render();
    return window.__hmbs.state();
  }, [test.toString(), limit]);
}

(async () => {
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1, locale: 'ja-JP' });
  await ctx.addInitScript(seeded, seed);
  const page = await ctx.newPage();
  page.on('pageerror', e => console.error('pageerror:', e.message));
  await page.goto(url);
  await page.waitForTimeout(600);

  /* a few days of life, then a weekday morning at work (focused) */
  await page.evaluate(() => { window.__hmbs.run(3); });
  let st = await until(page, () => !S.asleep && S.curAct === 'work' && S.min < S.busyUntil && hour() >= 10 && hour() < 12 && S.focus > 60 && !weekend(), 2000);
  console.log('scene:', st.time, st.emotion);
  await page.evaluate(() => { uiSpeed(0); uiTab('sim'); window.scrollTo(0, 0); });
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(out, 'screen-1-sim.png') });

  /* the brain map and the EEG at twice the size, for the cards */
  const art = await page.evaluate(() => {
    const big = (id, w, h, draw) => { const c = document.getElementById(id); c.width = w * 2; c.height = h * 2; const x = c.getContext('2d'); x.setTransform(2, 0, 0, 2, 0, 0); draw(); const u = c.toDataURL('image/png'); c.width = w; c.height = h; return u; };
    const r = { emo: emotion(), core: S.ph.core.toFixed(1), hr: Math.round(S.hr), mood: Math.round(S.mood), focus: Math.round(S.focus) };
    r.brain = big('brain', 600, 260, () => drawBrain());
    r.eeg = big('eeg', 600, 90, () => drawEEG(12345));
    return r;
  });

  for (const [n, tab] of [['2-mind', 'mind'], ['3-brain', 'brain'], ['5-data', 'data']]) {
    await page.evaluate(t => { uiTab(t); window.scrollTo(0, 0); }, tab);
    await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(out, 'screen-' + n + '.png') });
  }
  /* the spiking network tab: let it run, and do one perturbation test */
  await page.evaluate(() => { uiTab('snn'); window.scrollTo(0, 0); if (typeof snnTestUI === 'function') snnTestUI(); });
  await page.waitForTimeout(1500);
  await page.screenshot({ path: path.join(out, 'screen-4-snn.png') });
  art.raster = await page.evaluate(() => {
    if (typeof snnDraw !== 'function' || !document.getElementById('snnRaster')) return null;
    SNN.pause = true;
    const c = document.getElementById('snnRaster'); c.width = 1400; c.height = 440; const x = c.getContext('2d'); x.setTransform(2, 0, 0, 2, 0, 0); snnDraw();
    const u = c.toDataURL('image/png'); c.width = 700; c.height = 220; SNN.pause = false; return u;
  });

  /* the cards: the title, and the brain as the game draws it (spikes of the neuron model, or the brain map) */
  const chips = '<span>深部体温 ' + art.core + ' ℃</span><span>心拍 ' + art.hr + ' bpm</span><span>集中力 ' + art.focus + '</span><span>' + art.emo + '</span>';
  const css = '*{margin:0;box-sizing:border-box}body{overflow:hidden;font-family:"Noto Sans CJK JP","Noto Sans JP","Hiragino Sans",sans-serif;color:#e6edf3;background:radial-gradient(ellipse at 70% 0%,#173a55 0%,#0f1c28 40%,#0b0f14 75%);position:relative}' +
    '.dot{position:absolute;border-radius:50%;opacity:.85}.t{font-weight:900;letter-spacing:.005em;line-height:1.04;text-shadow:0 0 26px rgba(76,201,240,.5)}.tg{color:#4cc9f0;font-weight:700;white-space:nowrap}.sb{color:#a9bccd;font-weight:500;white-space:nowrap}' +
    '.chips span{display:inline-block;margin:0 8px 0 0;padding:5px 13px;border-radius:99px;background:rgba(18,26,35,.92);border:1px solid #2c4255;color:#cfe3f2;font-weight:700}' +
    '.band{position:absolute;left:0;right:0;background-size:100% 100%;-webkit-mask-image:linear-gradient(180deg,transparent 0,#000 18%,#000 82%,transparent 100%)}' +
    '.url{position:absolute;color:#7f95a8;font-weight:700;letter-spacing:.02em}';
  const dots = list => list.map(d => '<i class="dot" style="left:' + d[0] + 'px;top:' + d[1] + 'px;width:' + d[2] + 'px;height:' + d[2] + 'px;background:' + d[3] + '"></i>').join('');
  const band = (top, h) => art.raster ? '<div class="band" style="top:' + top + 'px;height:' + h + 'px;background-image:url(' + art.raster + ')"></div>' : '';
  const og = '<html><head><style>' + css + 'body{width:1200px;height:630px}</style></head><body>' +
    band(250, 300) +
    dots([[1112, 168, 30, '#9b5de5'], [1060, 214, 14, '#f4a261'], [30, 36, 22, '#2a9d8f']]) +
    '<div style="position:absolute;left:64px;top:50px">' +
    '<div class="t" style="font-size:72px">Human Mind-Body Simulator</div>' +
    '<div class="tg" style="font-size:33px;margin-top:14px">人体・脳・意識を、まるごとシミュレーション</div>' +
    '<div class="sb" style="font-size:21px;margin-top:8px">睡眠・ホルモン・脳波・感情・記憶・人間関係が、時間とともに影響しあう</div></div>' +
    '<div class="chips" style="position:absolute;left:64px;bottom:30px;font-size:19px">' + chips + '</div>' +
    '<div class="url" style="right:40px;bottom:38px;font-size:18px">無料・ブラウザで遊べる</div>' +
    '</body></html>';
  const cover = '<html><head><style>' + css + 'body{width:630px;height:500px}</style></head><body>' +
    band(236, 230) +
    dots([[560, 26, 24, '#9b5de5'], [28, 26, 18, '#2a9d8f']]) +
    '<div style="position:absolute;left:0;right:0;top:44px;text-align:center">' +
    '<div class="t" style="font-size:52px">Human Mind-Body<br>Simulator</div>' +
    '<div class="tg" style="font-size:23px;margin-top:14px">人体・脳・意識を、まるごとシミュレーション</div></div>' +
    '</body></html>';
  const card = await browser.newPage();
  await card.setViewportSize({ width: 1200, height: 630 });
  await card.setContent(og); await card.waitForTimeout(300);
  await card.screenshot({ path: path.join(out, 'og-1200x630.jpg'), type: 'jpeg', quality: 88 });
  await card.setViewportSize({ width: 630, height: 500 });
  await card.setContent(cover); await card.waitForTimeout(300);
  await card.screenshot({ path: path.join(out, 'cover-630x500.png') });
  await browser.close();
  console.log('saved to', out);
})().catch(e => { console.error(e); process.exit(2); });
