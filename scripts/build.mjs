import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
const read = file => readFileSync(file, 'utf8');
let sha = process.env.GITHUB_SHA;
if (!sha) {
  try { sha = execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); }
  catch { sha = 'local'; }
}
const version = /^[a-f0-9]{40}$/i.test(sha) ? sha.slice(0, 7) : 'local';
const data = {
  CSS: read('src/style.css'),
  SHIPPING: read('src/shipping.mjs').replace(/^export /gm, ''),
  APP: read('src/app.mjs'),
  YAML: JSON.stringify(read('.github/workflows/pipeline.yml')).replaceAll('<', '\\u003c'),
  VERSION: version
};
const html = read('src/index.html').replace(/@@([A-Z]+)@@/g, (_, key) => data[key]);
mkdirSync('dist', { recursive: true });
writeFileSync('dist/index.html', html);
console.log('Built dist/index.html for ' + version);
