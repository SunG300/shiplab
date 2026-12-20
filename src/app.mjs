// The simulator uses local examples. It never calls GitHub.
const $ = selector => document.querySelector(selector);
const all = selector => [...document.querySelectorAll(selector)];
const icons = {
  flow: 'M8 5a3 3 0 1 1-6 0 3 3 0 1 1 6 0M22 18a3 3 0 1 1-6 0 3 3 0 1 1 6 0M8 5h8q3 0 3 3v7M5 8v8q0 2 2 2h9',
  code: 'M7 6l-6 6 6 6m10-12 6 6-6 6M14 3l-4 18',
  book: 'M12 6Q7 3 2 5v15q5-2 10 1 5-3 10-1V5q-5-2-10 1v15',
  shop: 'M4 10v11h16V10M2 9l2-6h16l2 6q-2 5-7 1-3 4-6 0-5 4-7-1M9 21v-6h6v6',
  replay: 'M3 4v6h6M3 10a9 9 0 1 1 2 8',
  arrow: 'M3 12h18m-7-7 7 7-7 7',
  branch: 'M6 3v12m3 3a3 3 0 1 1-6 0 3 3 0 1 1 6 0M21 6a3 3 0 1 1-6 0 3 3 0 1 1 6 0M18 9q0 9-9 9',
  term: 'M3 5l7 7-7 7m10 0h8',
  pass: 'M5 12l5 5L20 7',
  fail: 'M6 6l12 12m0-12L6 18',
  skip: 'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0M6.5 17.5l11-11',
  pending: 'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0',
  running: 'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0M12 7v5l3 2',
  pr: 'M5 8v8m3-11a3 3 0 1 1-6 0 3 3 0 1 1 6 0m0 14a3 3 0 1 1-6 0 3 3 0 1 1 6 0m14 0a3 3 0 1 1-6 0 3 3 0 1 1 6 0M19 16V8q0-3-3-3h-4m3-3-3 3 3 3'
};
function icon(name) {
  return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + icons[name] + '"/></svg>';
}
all('[data-icon]').forEach(i => i.innerHTML = icon(i.dataset.icon));

let scenario = 0;
let selected = 'test';
let phase = 4;
let timer;
const labels = { pass:'Passed', fail:'Failed', skip:'Skipped', pending:'Waiting', running:'Running' };
const names = { trigger:'Pull request', syntax:'Check syntax', test:'Unit tests', build:'Build site', deploy:'Deploy Pages' };
const money = cents => '$' + (cents / 100).toFixed(2);
function statuses() {
  const bad = scenario === 0;
  return {
    trigger: 'event-node',
    syntax: phase < 1 ? 'running' : 'pass',
    test: phase < 2 ? 'running' : bad ? 'fail' : 'pass',
    build: phase < 2 ? 'pending' : bad ? 'skip' : phase < 3 ? 'running' : 'pass',
    deploy: phase < 3 && !(bad && phase >= 2) ? 'pending' : scenario !== 2 ? 'skip' : phase < 4 ? 'running' : 'pass'
  };
}

for (const job of Object.keys(names)) {
  const node = document.createElement('button');
  node.dataset.job = job;
  node.addEventListener('click', () => { selected = job; render(); });
  $('#nodes').append(node);
}

// Connect the visible edges of the job buttons in both layout directions.
function draw() {
  if ($('#pipeline').hidden) return;
  const vertical = matchMedia('(max-width:800px)').matches;
  const svg = $('#wires');
  const base = svg.getBoundingClientRect();
  function edge(job, end) {
    const rect = $('[data-job=' + job + ']').getBoundingClientRect();
    const x = rect.left - base.left, y = rect.top - base.top;
    return vertical ? [y + rect.height * end, x + rect.width/2] : [x + rect.width * end, y + rect.height/2];
  }
  const point = (x,y) => vertical ? y + ',' + x : x + ',' + y;
  const connections = [['trigger','syntax'],['trigger','test'],['syntax','build'],['test','build'],['build','deploy']];
  svg.innerHTML = connections.map(([from,to]) => {
    const [x,y] = edge(from,1), [u,v] = edge(to,0);
    const m = (x + u)/2;
    const active = ['pass','fail','running'].includes(statuses()[to]);
    const color = active ? '#879ee1' : '#bdc8da';
    const path = 'M' + point(x,y) + ' C' + point(m,y) + ' ' + point(m,v) + ' ' + point(u,v);
    return '<path d="' + path + '" fill="none" stroke="' + color + '" stroke-width="2"/><circle cx="' +
      (vertical?v:u) + '" cy="' + (vertical?u:v) + '" r="3" fill="' + color + '"/>';
  }).join('');
}
new ResizeObserver(draw).observe($('.network'));

function showLog() {
  const status = statuses()[selected];
  const merged = scenario === 2;
  const broken = scenario === 0;
  const entries = {
    trigger: [
      merged ? 'push → refs/heads/main\nWorkflow: ShipLab CI/CD\nStart: Check syntax + Unit tests' :
        'pull_request → main\nAction: ' + (broken ? 'opened' : 'synchronize') + '\nHead: feature/free-shipping\nStart: Check syntax + Unit tests',
      merged ? 'Merging creates a new run for the commit on main.' : 'A pull request proposes a change. Pushing a fix to that branch starts another run.'
    ],
    syntax: [
      '$ npm run check\nnode --check · src/shipping.mjs\n✓ All JavaScript files parsed',
      'Both > and >= are valid JavaScript. A syntax check cannot tell which rule the store promised.'
    ],
    test: broken ? [
      '$ npm test\n✗ free shipping at the threshold\n  Expected: 0 cents\n  Received: 599 cents\n3 passed · 1 failed · exit code 1',
      'At exactly $50, the comparison 5000 > 5000 is false. Use >= to include the boundary.'
    ] : [
      '$ npm test\n✓ $49.99 → $5.99 shipping\n✓ $50.00 → free shipping\n✓ $50.01 → free shipping\n✓ Invalid amounts rejected · 4 passed',
      'The test checks both sides of $50 and the exact boundary. All four tests now pass.'
    ],
    build: broken ? [
      'Skipped · Unit tests failed\nneeds: [syntax, test]',
      'The build depends on both checks. A failure in either job stops this path.'
    ] : [
      '$ npm run build\n✓ Built dist/index.html\n$ npm run smoke\n✓ Packaged page checked\n' +
        (merged ? '✓ Uploaded github-pages artifact' : 'Upload skipped · pull request'),
      merged ? 'An artifact is a saved build output. The deploy job uses this exact file.' : 'A pull request validates the build. Only a release from main uploads the Pages artifact.'
    ],
    deploy: merged ? [
      'Environment: github-pages\nArtifact: github-pages\nRun actions/deploy-pages\n✓ Site published · $50 rule active',
      'This is a simulated release. View store shows the code actually packaged in this copy.'
    ] : [
      'Skipped · ' + (broken ? 'Build site did not run' : 'pull_request is not eligible') + '\nRequired branch: main',
      'Deployment requires a successful build on main from a push or manual run. A pull request cannot publish.'
    ]
  };
  let [message, note] = entries[selected];
  if (status === 'pending') {
    message = 'Waiting for required jobs…';
    note = 'Dependencies must finish successfully before this job can run.';
  } else if (status === 'running') {
    message = message.split('\n')[0] + '\nRunning…';
    note = 'A runner is executing this job in its own environment.';
  }
  $('#logtitle').textContent = names[selected];
  $('#log').replaceChildren();
  message.split('\n').forEach((line,i) => {
    const span = document.createElement('span');
    span.dataset.num = i+1;
    span.className = line.startsWith('✓') ? 'good' : /✗|failed|Received/.test(line) ? 'bad' : line.startsWith('$') ? 'cmd' : '';
    span.textContent = line;
    $('#log').append(span);
  });
  $('#explain').textContent = note;
}

function render() {
  const merged = scenario === 2;
  const running = phase < 4;
  names.trigger = merged ? 'Push to main' : 'Pull request';
  $('#ref').textContent = merged ? 'main' : 'feature/free-shipping';
  $('#next').innerHTML = ['Fix &amp; push','Merge to main','Start over'][scenario] + '<i>' + icon(merged?'replay':'arrow') + '</i>';
  $('#next').disabled = running;
  $('#replay').disabled = running;
  all('[data-case]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.case === scenario));
  const states = statuses();
  all('.network button').forEach(button => {
    const key = button.dataset.job;
    const state = states[key];
    const event = key === 'trigger';
    button.className = 'node ' + state;
    button.setAttribute('aria-pressed',selected === key);
    button.innerHTML = '<i>' + icon(event ? merged ? 'branch' : 'pr' : state) +
      '</i><span><strong>' + names[key] + '</strong><small>' +
      (event ? merged ? 'push' : 'pull_request' : labels[state]) + '</small></span>';
  });
  const [state,title,text] = running ? ['running','Run in progress','Watch the jobs change as each dependency finishes.'] : [
    ['fail','Run failed','One test failed. The build and deployment were skipped.'],
    ['pass','Checks passed','The pull request builds successfully. Production stays unchanged.'],
    ['pass','Site deployed','The simulated store now offers free shipping from $50.']
  ][scenario];
  $('#result').className = state;
  $('#result').innerHTML = '<i>' + icon(state) + '</i><strong>' + title + '</strong><span>' + text +
    '</span><button id="source">View YAML <i>' + icon('arrow') + '</i></button>';
  $('#source').onclick = () => { view('workflow'); highlight(selected); };
  showLog();
  updateQuote('preview');
  draw();
}

function play(which) {
  clearTimeout(timer);
  scenario = which;
  phase = matchMedia('(prefers-reduced-motion:reduce)').matches ? 4 : 0;
  function step() {
    selected = phase < 2 || scenario === 0 ? 'test' : phase === 2 ? 'build' : scenario === 2 ? 'deploy' : 'build';
    render();
    if (phase < 4) timer = setTimeout(() => {
      phase++;
      if ((phase === 2 && scenario === 0) || (phase === 3 && scenario === 1)) phase = 4;
      step();
    }, 780);
  }
  step();
}
$('#next').onclick = () => play((scenario + 1) % 3);
$('#replay').onclick = () => play(scenario);
all('[data-case]').forEach(btn => btn.onclick = () => play(+btn.dataset.case));

const parcel = '<svg viewBox="0 0 68 65" aria-hidden="true"><ellipse cx="34" cy="57" rx="32" ry="5" fill="#dde5f2"/>' +
  '<path d="M4 17 34 3l30 14-30 15Z" fill="#f6c882"/><path d="M4 17v30l30 15V32Z" fill="#db914a"/>' +
  '<path d="M64 17v30L34 62V32Z" fill="#efad62"/><path d="M15 12 45 26v13l8-4V22L23 8Z" fill="#ffe1ac"/>' +
  '<path d="M9 34v10l13 6V40Z" fill="white"/><path d="m12 38 7 3m-7 0 5 2" stroke="#694626" stroke-width="1.5"/></svg>';
for (const id of ['preview','shop']) {
  const demo = id === 'preview';
  $('#' + id).innerHTML =
    '<div class="preview-title"><h2>' + (demo?'Checkout preview':'Your cart') + '</h2><small></small></div>' +
    '<div class="item">' + parcel + '<div><strong></strong><p>Standard delivery · 3–5 days</p></div></div>' +
    '<label class="price">Cart subtotal <span>$ <input type="number" min="0" max="999999" step="0.01" value="50.00" aria-label="Cart subtotal in dollars"></span></label>' +
    '<div class="price">Shipping <strong class="fee"></strong></div>' +
    '<div class="price total">Order total <strong aria-live="polite"></strong></div>';
  $('#' + id + ' input').oninput = () => updateQuote(id);
}
function updateQuote(id) {
  const section = $('#' + id);
  const find = s => section.querySelector(s);
  const demo = id === 'preview';
  const field = find('input');
  const valid = field.value !== '' && field.validity.valid;
  const cents = Math.round(field.valueAsNumber*100);
  const threshold = demo ? 5000 : freeFrom;
  find('small').textContent = demo ? (scenario === 2 ? 'main · simulation' : 'PR · simulation') : 'Current build';
  find('.item strong').textContent = 'Free shipping from $' + threshold/100;
  // Only the first scenario reproduces the incorrect, exclusive comparison.
  const fee = !valid ? null : demo && scenario === 0 ? (cents > threshold ? 0 : 599) : shippingCents(cents, threshold);
  find('.fee').textContent = !valid ? 'Enter a valid amount' : fee === 0 ? 'Free' : money(fee);
  find('.fee').className = 'fee ' + (demo && cents === 5000 && scenario === 0 ? 'fail' : fee === 0 ? 'pass' : '');
  find('.total strong').textContent = valid ? money(cents + fee) : '—';
}
$('#policy').textContent = 'This build offers free shipping from $' + freeFrom/100 + '.';
updateQuote('shop');

const notes = {
  trigger:['Events and permissions','Pull requests targeting main, pushes to main and manual runs start this workflow. Jobs get read access by default.'],
  syntax:['Check syntax','A runner checks out the code, sets up Node.js 24 and parses the JavaScript files.'],
  test:['Unit tests','No needs entry links these first two jobs. GitHub can run them in parallel on separate runners.'],
  build:['Build site','Both checks are prerequisites. The smoke check inspects the packaged HTML. Only eligible main runs upload it.'],
  deploy:['Deploy Pages','This job needs a successful build and a non-PR run on main. Only it receives Pages and identity token write permissions.']
};
let group = 'trigger';
workflowText.trimEnd().split('\n').forEach((line,index) => {
  const match = line.match(/^  (syntax|test|build|deploy):$/);
  if (match) group = match[1];
  const span = document.createElement('span');
  span.dataset.num = index + 1;
  span.dataset.group = group;
  span.textContent = line || ' ';
  $('#yaml').append(span);
});
for (const [key,[name,note]] of Object.entries(notes)) {
  const button = document.createElement('button');
  button.innerHTML = name + '<p>' + note + '</p>';
  button.dataset.key = key;
  button.onclick = () => highlight(key);
  $('#annotations').append(button);
}
function highlight(key) {
  all('[data-key]').forEach(b => b.setAttribute('aria-pressed', b.dataset.key === key));
  all('[data-group]').forEach(s => s.classList.toggle('lit',s.dataset.group === key));
  const container = $('#yaml');
  container.scrollTop += $('#yaml .lit').getBoundingClientRect().top - container.getBoundingClientRect().top - 14;
}
function view(id) {
  all('main > section').forEach(section => section.hidden = section.id !== id);
  all('header [data-view]').forEach(b => b.classList.toggle('active', b.dataset.view === id));
  if (id === 'workflow') highlight(selected);
  window.scrollTo(0,0);
}
all('[data-view]').forEach(b => b.onclick = () => view(b.dataset.view));
view('pipeline');
render();
