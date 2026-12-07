// Reports changed pages to IndexNow (Bing, Yandex, Seznam and others) after a deploy.
// Only runs when the own domain is connected and NOINDEX is not set.
//   node tools/indexnow.mjs           – send only URLs not sent before (diff against data/indexnow-sent.json)
//   node tools/indexnow.mjs --all     – send every URL in the sitemap
//   node tools/indexnow.mjs --dry     – show what would be sent
import { readFile, readdir, writeFile, mkdir } from 'node:fs/promises';

const host = process.env.SITE_DOMAIN;
const OUT = process.env.OUT || 'dist';
if (!host || process.env.NOINDEX === '1' || host.endsWith('github.io')) { console.log('Skipping IndexNow (preview)'); process.exit(0); }
const key = (await readdir('site')).find((f) => /^[0-9a-f]{32}\.txt$/.test(f))?.slice(0, 32);
const urls = JSON.parse(await readFile(`${OUT}/indexnow.json`, 'utf8'));
const sentFile = 'data/indexnow-sent.json';
const sent = new Set(JSON.parse(await readFile(sentFile, 'utf8').catch(() => '[]')));
const list = process.argv.includes('--all') ? urls : urls.filter((u) => !sent.has(u));
if (!key || !list.length) { console.log('Nothing to report'); process.exit(0); }
if (process.argv.includes('--dry')) { console.log(list.join('\n')); process.exit(0); }
for (let i = 0; i < list.length; i += 9000) {
  const res = await fetch('https://api.indexnow.org/indexnow', { method: 'POST', headers: { 'Content-Type': 'application/json; charset=utf-8' }, body: JSON.stringify({ host, key, keyLocation: `https://${host}/${key}.txt`, urlList: list.slice(i, i + 9000) }) });
  console.log(`IndexNow: ${res.status} for ${list.slice(i, i + 9000).length} URLs`);
  // IndexNow is a courtesy ping: a refusal (e.g. 403 while the key file is not yet verified) must not
  // turn the deploy red. Report it as a warning annotation and stop without recording the URLs as sent.
  if (res.status >= 300) { console.log(`::warning::IndexNow answered ${res.status}: ${(await res.text()).slice(0, 200)}`); process.exit(0); }
}
await mkdir('data', { recursive: true });
await writeFile(sentFile, JSON.stringify([...new Set([...sent, ...list])].sort(), null, 0));
