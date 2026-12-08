// Cache buster. Run `node bump.js` before every deploy (the GitHub Action in .github/workflows does it for you on each push).
// It stamps a new build id into every page, adds ?v=<id> to every local css/js/image so browsers fetch the new files,
// and writes version.json. Open tabs and devices that loaded the site earlier compare their build id with version.json
// (see theme.js) and refresh themselves.
const fs = require('fs');
const id = new Date().toISOString().replace(/\D/g, '').slice(0, 14);
for (const f of fs.readdirSync('.').filter((n) => n.endsWith('.html') && !n.startsWith('google'))) {
  let s = fs.readFileSync(f, 'utf8');
  s = s.replace(/((?:src|href)="(?:assets\/[^"?]+|[\w-]+\.(?:css|js)))(?:\?v=[\w.-]+)?"/g, `$1?v=${id}"`);
  s = /<meta name="build"/.test(s)
    ? s.replace(/<meta name="build" content="[^"]*">/, `<meta name="build" content="${id}">`)
    : s.replace(/(<meta charset="utf-8">)/i, `$1\n<meta name="build" content="${id}">`);
  fs.writeFileSync(f, s);
}
fs.writeFileSync('version.json', JSON.stringify({ v: id }) + '\n');
console.log('build', id);
