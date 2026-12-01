// promo/next-post.txt の文を SNS に投稿する（.github/workflows/announce.yml から動かす。外部のライブラリは使わない）。
// GitHub の Secret（環境変数）を登録したサービスにだけ投稿する。どれも登録していなければ、何もしないで終わる。
//   Bluesky : BLUESKY_HANDLE（例 example.bsky.social）、BLUESKY_APP_PASSWORD（設定の「アプリパスワード」。ふだんのパスワードは使わない）
//   Mastodon: MASTODON_URL（例 https://mastodon.social）、MASTODON_TOKEN（write:statuses だけのアクセストークン）
//   Misskey : MISSKEY_URL（例 https://misskey.io）、MISSKEY_TOKEN（「ノートを作成・削除する」だけのアクセストークン）
//   Discord : DISCORD_WEBHOOK_URL（チャンネルのウェブフック URL）
// 使い方：node tools/announce.mjs promo/next-post.txt [--dry-run]
//   --dry-run は送らずに、送る内容を表示するだけ。「#」で始まる行は投稿しない。
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const args = process.argv.slice(2);
const file = args.find(a => !a.startsWith('--')) || 'promo/next-post.txt';
const dry = args.includes('--dry-run');
const env = process.env;

const text = readFileSync(file, 'utf8').split(/\r?\n/).filter(l => !l.startsWith('#')).join('\n').trim();
if (!text) { console.log('投稿する文がないので、何もしないで終わります。'); process.exit(0); }

const graphemes = s => [...new Intl.Segmenter('ja', { granularity: 'grapheme' }).segment(s)].length;
const bytes = s => Buffer.byteLength(s, 'utf8');
const lang = /[぀-ヿ一-鿿]/.test(text) ? 'ja' : 'en';
const URL_RE = /https?:\/\/[A-Za-z0-9\-._~:/?#[\]@!$&'()*+,;=%]+/g;
const urls = [...text.matchAll(URL_RE)].map(m => ({ i: m.index, s: m[0].replace(/[.,!?)]+$/, '') }));

/* Bluesky needs links and hashtags marked by their byte positions (facets), or they show as plain text */
function bskyFacets() {
  const f = [];
  for (const u of urls) {
    const start = bytes(text.slice(0, u.i));
    f.push({ index: { byteStart: start, byteEnd: start + bytes(u.s) }, features: [{ $type: 'app.bsky.richtext.facet#link', uri: u.s }] });
  }
  for (const m of text.matchAll(/(^|[\s　])#([^\s　#.,!?、。！？]+)/g)) {
    const at = m.index + m[1].length;
    if (urls.some(u => at >= u.i && at < u.i + u.s.length)) continue;
    const start = bytes(text.slice(0, at));
    f.push({ index: { byteStart: start, byteEnd: start + bytes('#' + m[2]) }, features: [{ $type: 'app.bsky.richtext.facet#tag', tag: m[2] }] });
  }
  return f;
}

async function call(url, opt) {
  const r = await fetch(url, opt);
  const body = await r.text();
  if (!r.ok) throw new Error(r.status + ' ' + body.slice(0, 300));
  try { return JSON.parse(body); } catch (e) { return {}; }
}
const json = (o, extra) => ({ method: 'POST', headers: Object.assign({ 'Content-Type': 'application/json' }, extra || {}), body: JSON.stringify(o) });

/* a link card for the first URL, from that page's og: tags (skipped quietly if anything fails) */
async function bskyCard(svc, jwt) {
  if (!urls.length) return null;
  try {
    const html = await (await fetch(urls[0].s)).text();
    const og = k => { const m = html.match(new RegExp('<meta[^>]+property="og:' + k + '"[^>]+content="([^"]*)"')); return m ? m[1] : ''; };
    const ext = { uri: urls[0].s, title: og('title'), description: og('description') };
    const img = og('image');
    if (img) {
      const ir = await fetch(img), buf = Buffer.from(await ir.arrayBuffer());
      if (ir.ok && buf.length < 950000) {
        const up = await call(svc + '/xrpc/com.atproto.repo.uploadBlob', { method: 'POST', headers: { 'Content-Type': ir.headers.get('content-type') || 'image/jpeg', Authorization: 'Bearer ' + jwt }, body: buf });
        if (up.blob) ext.thumb = up.blob;
      }
    }
    return { $type: 'app.bsky.embed.external', external: ext };
  } catch (e) { console.log('Bluesky：リンクのカードは付けられませんでした（' + e.message + '）'); return null; }
}

const services = [
  {
    name: 'Bluesky', need: ['BLUESKY_HANDLE', 'BLUESKY_APP_PASSWORD'], max: 300,
    async post() {
      const svc = (env.BLUESKY_SERVICE || 'https://bsky.social').replace(/\/$/, '');
      const s = await call(svc + '/xrpc/com.atproto.server.createSession', json({ identifier: env.BLUESKY_HANDLE, password: env.BLUESKY_APP_PASSWORD }));
      const record = { $type: 'app.bsky.feed.post', text, facets: bskyFacets(), langs: [lang], createdAt: new Date().toISOString() };
      const card = await bskyCard(svc, s.accessJwt); if (card) record.embed = card;
      const r = await call(svc + '/xrpc/com.atproto.repo.createRecord', json({ repo: s.did, collection: 'app.bsky.feed.post', record }, { Authorization: 'Bearer ' + s.accessJwt }));
      return 'https://bsky.app/profile/' + (s.handle || env.BLUESKY_HANDLE) + '/post/' + String(r.uri || '').split('/').pop();
    }
  },
  {
    name: 'Mastodon', need: ['MASTODON_URL', 'MASTODON_TOKEN'], max: 500,
    async post() {
      const key = createHash('sha256').update(text).digest('hex').slice(0, 32);
      const r = await call(env.MASTODON_URL.replace(/\/$/, '') + '/api/v1/statuses', json({ status: text, visibility: 'public', language: lang }, { Authorization: 'Bearer ' + env.MASTODON_TOKEN, 'Idempotency-Key': key }));
      return r.url || '';
    }
  },
  {
    name: 'Misskey', need: ['MISSKEY_URL', 'MISSKEY_TOKEN'], max: 3000,
    async post() {
      const base = env.MISSKEY_URL.replace(/\/$/, '');
      const r = await call(base + '/api/notes/create', json({ i: env.MISSKEY_TOKEN, text, visibility: 'public' }));
      return r.createdNote ? base + '/notes/' + r.createdNote.id : '';
    }
  },
  {
    name: 'Discord', need: ['DISCORD_WEBHOOK_URL'], max: 2000,
    async post() { await call(env.DISCORD_WEBHOOK_URL, json({ content: text })); return ''; }
  }
];

let failed = 0, used = 0;
for (const s of services) {
  if (!s.need.every(k => env[k])) { console.log(s.name + '：Secret がないので投稿しません。'); continue; }
  used++;
  if (graphemes(text) > s.max) { console.log(s.name + '：文が長すぎます（' + graphemes(text) + ' 文字、上限 ' + s.max + '）。'); failed++; continue; }
  if (dry) { console.log(s.name + '：送る予定（dry-run）', s.name === 'Bluesky' ? JSON.stringify(bskyFacets()) : ''); continue; }
  try { const where = await s.post(); console.log(s.name + '：投稿しました ' + where); }
  catch (e) { console.log(s.name + '：投稿できませんでした（' + e.message + '）'); failed++; }
}
console.log('文（' + graphemes(text) + ' 文字）：\n' + text);
if (!used) console.log('どのサービスの Secret もまだないので、何もしませんでした。');
process.exit(failed ? 1 : 0);
