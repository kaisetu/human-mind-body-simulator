/* tools/check.js が使う部品：引数、画像の大きさ、X の文字数、乱数の固定と共有メニューの記録、宣伝と確認の仕組みの有無 */
const fs = require('fs');
const path = require('path');

const PAGE = 'https://kaisetu.github.io/human-mind-body-simulator/';
const TAG = '#HumanMindBodySimulator';

function parseArgs(argv) {
  const a = {};
  argv.forEach(s => { const m = s.match(/^--([^=]+)(?:=(.*))?$/); if (m) a[m[1]] = m[2] === undefined ? true : m[2]; });
  return a;
}
/* width and height of a PNG or JPEG file */
function imageSize(file) {
  try {
    const b = fs.readFileSync(file);
    if (b.readUInt32BE(0) === 0x89504e47) return [b.readUInt32BE(16), b.readUInt32BE(20)];
    for (let i = 2; i < b.length - 9;) {
      if (b[i] !== 0xff) { i++; continue; }
      const m = b[i + 1];
      if (m >= 0xc0 && m <= 0xc3) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)];
      i += 2 + b.readUInt16BE(i + 2);
    }
  } catch (e) {}
  return null;
}
/* the length X counts for a text and a link (CJK characters count 2, a link 23) */
function xLength(text) {
  let n = 0;
  for (const ch of text) { const c = ch.codePointAt(0); n += (c <= 0x10ff || (c >= 0x2000 && c <= 0x200d) || (c >= 0x2010 && c <= 0x201f) || (c >= 0x2032 && c <= 0x2037)) ? 1 : 2; }
  return n + 24;
}
/* runs in the page before the game: a fixed random sequence (seed), and a share sheet that records what it was given */
function initScript(sd) {
  if (sd) { let s = sd >>> 0; Math.random = function () { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; window.__reseed = v => { s = v >>> 0; }; }
  window.__shared = [];
  Object.defineProperty(Navigator.prototype, 'share', { configurable: true, get() { return window.__noShare ? undefined : function (d) { window.__shared.push(d); return Promise.resolve(); }; } });
}
/* the share card, structured data, share button and check hook are still in the page (AGENTS.md 4) */
async function mechanisms(page, root) {
  const hd = await page.evaluate(() => {
    const at = (sel, a) => { const e = document.querySelector(sel); return e ? e.getAttribute(a) : null; };
    let ld = null; try { ld = JSON.parse(document.querySelector('script[type="application/ld+json"]').textContent); } catch (e) {}
    return { title: document.title, desc: at('meta[name="description"]', 'content'), canonical: at('link[rel="canonical"]', 'href'), ogTitle: at('meta[property="og:title"]', 'content'), ogImage: at('meta[property="og:image"]', 'content'), card: at('meta[name="twitter:card"]', 'content'), ld, share: !!document.getElementById('btnShare'), hook: !!window.__hmbs,
      /* AGENTS.md の8：担当ごとの読み込み区画と、Claude の区画のファイル（消えると「データについて」タブや睡眠のモデルが止まる） */
      sections: ['ChatGPT', 'Perplexity', 'Claude', 'Muse'].every(n => document.documentElement.outerHTML.indexOf('<!-- ' + n + ' additions') >= 0),
      claude: typeof abHTML === 'function' && typeof slPanelHTML === 'function' && typeof rgIdx === 'function' &&
        /* 2026-12-08 の大刷新：上の欄・目標・図鑑・因果の内訳 */ typeof hzRender === 'function' && typeof qsTabHTML === 'function' && typeof dcPanelHTML === 'function' && typeof czRows === 'function' && !!document.getElementById('hero') &&
        /* 2026-12-08：カフェインの耐性と離脱・睡眠慣性・因果の登録窓口 */ typeof cfWd === 'function' && typeof siNow === 'function' && typeof czReg === 'function' };
  });
  const img = hd.ogImage && hd.ogImage.indexOf(PAGE) === 0 ? imageSize(path.join(root, hd.ogImage.slice(PAGE.length))) : null;
  const m = {
    title: /Human Mind-Body Simulator/.test(hd.title || ''), description: (hd.desc || '').length >= 50, canonical: hd.canonical === PAGE, ogTitle: !!hd.ogTitle,
    ogImage: !!img && img[0] === 1200 && img[1] === 630, twitterCard: hd.card === 'summary_large_image',
    structuredData: !!hd.ld && hd.ld['@type'] === 'VideoGame' && hd.ld.url === PAGE && !!hd.ld.name, shareButton: hd.share, hook: hd.hook,
    sections: hd.sections, claudeScripts: hd.claude
  };
  m.ok = Object.keys(m).every(k => m[k]);
  return m;
}

module.exports = { PAGE, TAG, parseArgs, imageSize, xLength, initScript, mechanisms };
