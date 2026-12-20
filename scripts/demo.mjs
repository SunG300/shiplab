// Make just the edits shown in the walkthrough. Never reset the working tree.
import { readFileSync, writeFileSync } from 'node:fs';
const src = 'src/shipping.mjs';
const tests = 'test/shipping.test.mjs';
let code = readFileSync(src, 'utf8');
let spec = readFileSync(tests, 'utf8');

function change(text, before, after) {
  if (text.split(before).length !== 2) {
    throw new Error('Unexpected demo state. Expected one occurrence of ' + before);
  }
  return text.replace(before, after);
}

switch (process.argv[2]) {
  case 'bug':
    code = change(code, 'freeFrom = 7500', 'freeFrom = 5000');
    code = change(code, 'subtotal >= threshold', 'subtotal > threshold');
    spec = change(spec, 'target = 7500', 'target = 5000');
    writeFileSync(tests, spec);
    break;
  case 'fix':
    code = change(code, 'subtotal > threshold', 'subtotal >= threshold');
    break;
  default:
    throw new Error('Choose bug or fix');
}
writeFileSync(src, code);
console.log('Review git diff, then run npm test.');
