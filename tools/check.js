#!/usr/bin/env node
/*
  index.html の動作確認（既定はスマホ縦画面）。タブ・手動の行動・会話・速さ・自律モード・セーブとロード・シェア・リセットを
  実際に操作し、コンソールのエラーと状態の NaN を調べる。共有カード・構造化データ・シェア・確認用フックが残っているか
  （mechanisms）も確かめる。問題がなければ ok: true、終了コード 0。window.__hmbs（ext-check.js）と Playwright を使う（部品は check-lib.js）。
    node tools/check.js [--days=7] [--size=390x844] [--seed=1] [--shots=/tmp/shots] [--url=http://127.0.0.1:4173/]
  --days 自律モードで進める日数 / --size 幅 800 未満はタッチで操作 / --seed 乱数を固定し、自律モードは新しい一生から進める（変更の前後を比べる）
  --shots 等倍のスクリーンショットを保存 / --url file:// の代わりに開く URL
*/
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');
const { PAGE, TAG, parseArgs, xLength, initScript, mechanisms } = require('./check-lib.js');

const args = parseArgs(process.argv.slice(2));
const days = Math.max(1, Number(args.days || 7));
const size = String(args.size || '390x844').split('x').map(Number);
const mobile = size[0] < 800;
const seed = args.seed ? Number(args.seed) : 0;
const shots = args.shots ? String(args.shots) : null;
const root = path.resolve(__dirname, '..');
const url = args.url ? String(args.url) : 'file://' + path.join(root, 'index.html');

(async () => {
  if (shots) fs.mkdirSync(shots, { recursive: true });
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: size[0], height: size[1] }, deviceScaleFactor: 1, isMobile: mobile, hasTouch: mobile, locale: 'ja-JP' });
  await ctx.addInitScript(initScript, seed);
  const page = await ctx.newPage();
  const errors = [];
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.type() + ': ' + m.text()); });
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  const shot = async name => { if (shots) await page.screenshot({ path: path.join(shots, name + '.png') }); };
  const press = async loc => { await loc.scrollIntoViewIfNeeded(); if (mobile) await loc.tap(); else await loc.click(); await page.waitForTimeout(120); };
  const H = () => page.evaluate(() => window.__hmbs.state());
  const out = { ok: false, url, size: size.join('x'), mobile, seed: seed || null, days };

  await page.goto(url);
  await page.waitForTimeout(700);
  await shot('0-start');

  /* 1. the shared mechanisms are still there */
  const mech = await mechanisms(page, root);
  out.mechanisms = mech;
  if (!mech.hook) throw new Error('window.__hmbs がない（ext-check.js が読み込まれていない）');
  const start = await H();

  /* 2. every tab opens and shows something (a "test" button in a tab is pressed once) */
  const tabIds = await page.evaluate(() => (typeof EXT_TABS !== 'undefined' ? EXT_TABS : []).map(t => t[0]));
  out.tabs = [];
  for (const id of tabIds) {
    const b = page.locator('#tb_' + id);
    if (!(await b.count())) { out.tabs.push({ id, ok: false }); continue; }
    await press(b);
    await page.waitForTimeout(200);
    const r = await page.evaluate(id => { const el = document.getElementById(id === 'sim' ? 'mainSim' : 'tab_' + id); return { shown: !!el && el.offsetParent !== null, text: el ? el.innerText.length : 0 }; }, id);
    const t = page.locator('#tab_' + id + ' button', { hasText: 'テスト' });
    if (id !== 'sim' && await t.count()) { await press(t.first()); await page.waitForTimeout(200); r.test = true; }
    r.ok = r.shown && r.text >= 20;
    if (id !== 'sim') await shot('2-tab-' + id);
    out.tabs.push(Object.assign({ id }, r));
  }
  await press(page.locator('#tb_sim'));

  /* 3. manual actions and a conversation */
  const before = await H(), pressed = [];
  for (const name of ['水を飲む', '食事をとる', '仕事に集中', '休憩する', '散歩する']) {
    if (pressed.length >= 3) break;
    const b = page.locator('#actions button', { hasText: name });
    if (await b.count()) { await press(b.first()); pressed.push(name); }
  }
  const talkBtn = page.locator('#npcPanel button', { hasText: '雑談' });
  const talked = !!(await talkBtn.count());
  if (talked) await press(talkBtn.first());
  const after = await H();
  const sum = c => Object.keys(c).reduce((a, k) => a + c[k], 0);
  out.actions = { pressed, talked, done: sum(after.counts) - sum(before.counts), minutes: after.min - before.min };
  out.actions.ok = pressed.length >= 2 && out.actions.done >= pressed.length + (talked ? 1 : 0) && out.actions.minutes > 0;
  await shot('1-sim');

  /* 4. the clock runs at the fastest speed, and stops */
  const m0 = (await H()).min;
  await press(page.locator('#sp3'));
  await page.waitForTimeout(1500);
  await press(page.locator('#sp0'));
  const m1 = (await H()).min;
  await page.waitForTimeout(400);
  out.speed = { minutes: m1 - m0, stopped: (await H()).min === m1 };
  out.speed.ok = out.speed.minutes >= 60 && out.speed.stopped;

  /* 5. autonomous mode for some days */
  await press(page.locator('#autoBtn'));
  const autoOn = (await H()).auto, t0 = Date.now();
  /* with --seed, start the run from a new life and the same random sequence, so runs before and after a change can be compared */
  if (seed) await page.evaluate(sd => { reset(); window.__reseed(sd); render(); }, seed);
  const from = (await H()).time;
  const st = await page.evaluate(n => window.__hmbs.run(n), days);
  const bad = await page.evaluate(() => window.__hmbs.bad());
  const panels = await page.evaluate(() => ({ days: document.querySelectorAll('#daysList > div').length, sleeps: document.querySelectorAll('#sleepList > div').length, log: document.querySelectorAll('#log > div').length }));
  const kinds = Object.keys(st.counts).length;
  out.auto = { autoOn, from, to: st.time, ms: Date.now() - t0, mood: st.mood, health: st.health, stress: st.stress, money: st.money, collapses: st.collapses, sick: st.sick, ach: st.ach + '/' + st.achTotal, sleeps: st.sleeps, sleepQ: st.sleepQ, talks: st.counts.talk || 0, kinds, counts: st.counts, panels, bad, saveSize: await page.evaluate(() => window.__hmbs.saveSize()) };
  out.auto.ok = autoOn && st.day >= after.day + days && !bad.length && st.sleeps >= Math.min(days, 14) - 1 && kinds >= 5 && panels.log > 0 && (days < 2 || panels.days > 0);
  await shot('3-after-run');

  /* 6. save, move on, load: the clock comes back */
  await press(page.locator('header button', { hasText: 'セーブ' }));
  const saved = await H();
  const skip = page.locator('#actions button', { hasText: '+2時間' });
  if (await skip.count()) await press(skip.first()); else await page.evaluate(() => { advance(120, false); render(); });
  const moved = await H();
  await press(page.locator('header button', { hasText: 'ロード' }));
  const loaded = await H();
  const stored = await page.evaluate(() => { try { return !!localStorage.getItem(SAVE_KEY); } catch (e) { return false; } });
  out.saveLoad = { saved: saved.time, moved: moved.time, loaded: loaded.time, stored, ok: stored && moved.min > saved.min && loaded.min === saved.min };

  /* 7. share: the share sheet gets the text and the public URL; without one, links to post it appear */
  await press(page.locator('#btnShare'));
  const sent = await page.evaluate(() => window.__shared.slice());
  await page.evaluate(() => { window.__noShare = true; });
  await press(page.locator('#btnShare'));
  const box = await page.evaluate(() => { const b = document.getElementById('shareBox'); return { shown: !!b && !b.hidden && b.offsetParent !== null, links: b ? [...b.querySelectorAll('a')].map(a => a.href.split('?')[0]) : [], text: (document.getElementById('shareTxt') || {}).textContent || '' }; });
  await shot('4-share');
  if (await page.locator('#btnShareCopy').count()) await press(page.locator('#btnShareCopy'));
  const close = page.locator('#shareBox button', { hasText: '閉じる' });
  if (await close.count()) await press(close.first());
  const closed = await page.evaluate(() => document.getElementById('shareBox').hidden);
  const s = sent[0] || {};
  out.share = { text: s.text || '', url: s.url || '', xLength: s.text ? xLength(s.text) : 0, boxShown: box.shown, links: box.links, closed };
  out.share.ok = sent.length === 1 && (s.text || '').indexOf(TAG) >= 0 && s.url === PAGE && out.share.xLength <= 280 && box.shown && box.links.length >= 4 && box.text.indexOf(PAGE) >= 0 && closed;

  /* 8. reset (accept the confirm dialog) */
  page.once('dialog', d => d.accept());
  await press(page.locator('header button', { hasText: 'リセット' }));
  const rs = await H();
  out.reset = { time: rs.time, ok: rs.day === 1 && rs.min === start.min && rs.collapses === 0 };

  await browser.close();
  out.errors = errors;
  out.ok = !errors.length && mech.ok && out.tabs.length > 0 && out.tabs.every(t => t.ok) && out.actions.ok && out.speed.ok && out.auto.ok && out.saveLoad.ok && out.share.ok && out.reset.ok;
  console.log(JSON.stringify(out, null, 1));
  process.exit(out.ok ? 0 : 1);
})().catch(e => { console.error(e); process.exit(2); });
