import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdir, readFile } from 'node:fs/promises';
import { extname, join, resolve } from 'node:path';

const repo = resolve(process.argv[2] ?? '.');
const shots = resolve(process.argv[3] ?? 'shots');
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright-core');
const dist = join(repo, 'dist-site');
const checks = JSON.parse(await readFile(join(repo, 'assets/samples/charts.json'), 'utf8'));
const upload = join(repo, 'fixtures/charts/m05.png');
const manifest = JSON.parse(await readFile(join(dist, 'app/samples.json'), 'utf8'));
const types = { '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json',
  '.html': 'text/html', '.png': 'image/png', '.ttf': 'font/ttf' };
const harness = `<!doctype html><html lang="en"><meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <link rel="stylesheet" href="/app/app.css"><div id="app"></div>
  <script type="module">
    import { createApp } from '/app/index.js';
    const samples = await (await fetch('/audit-checks.json')).json();
    let request;
    window.audit = {
      reads: 0,
      stage(stage) { request.options.onEvent({ type: 'stage', stage }); },
      row() { request.options.onEvent({ type: 'row', index: 1, row: { label: 'RAW_AI_SENTINEL', value: 998112345 } }); },
      download() { request.options.onEvent({ type: 'download', file: 'encoder', received: 40000000 }); },
      ask() {
        const { options } = request;
        void options.beforeModel(options.signal).catch(() => {});
      },
      done(id, none = false) {
        const check = structuredClone(samples.find(sample => sample.id === id).result);
        for (const row of check.rows) {
          if (none) row.status = 'differs';
          if (row.status !== 'match') row.row = { label: 'RAW_AI_SENTINEL', value: 998112345 };
        }
        request.resolve({ check });
      },
      fail() { request.reject(new Error('RAW_AI_SENTINEL')); },
    };
    await createApp(document.querySelector('#app'), {
      engine: {
        read(input, options) {
          window.audit.reads++;
          return new Promise((resolve, reject) => {
            request = { options, resolve, reject };
            options.signal.addEventListener('abort', () => reject(options.signal.reason), { once: true });
          });
        },
      },
    });
  </script>`;

const server = createServer(async (req, res) => {
  try {
    const { pathname } = new URL(req.url, 'http://127.0.0.1');
    if (pathname === '/audit.html') {
      res.writeHead(200, { 'Content-Type': 'text/html' }).end(harness);
    } else if (pathname === '/audit-checks.json') {
      res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify(checks));
    } else {
      const path = resolve(dist, '.' + (pathname === '/' ? '/index.html' : pathname));
      if (!path.startsWith(dist + '/')) throw new Error('Outside the site directory');
      const body = await readFile(path);
      res.writeHead(200, { 'Content-Type': types[extname(path)] ?? 'application/octet-stream' }).end(body);
    }
  } catch {
    res.writeHead(404).end();
  }
});

let browser;
const errors = [];
const missing = /RAW_AI_SENTINEL|998112345/;
const axisNote = 'This app does not read the axis title or its unit.';
const modelError = 'The AI model could not be loaded. Check your connection and try again.';
const refused = manifest.find(sample => sample.id === 'x01').presentation.summary;
const live = page => page.locator('#app > [role=status]');
const focused = page => page.locator(':focus');
const state = page => page.locator('#app').getAttribute('data-app-state');
const readLog = page => page.evaluate(() => window.updates);
const clearLog = page => page.evaluate(() => { window.updates.length = 0; });
const audio = page => page.evaluate(() => window.audioLog);
const pass = (number, detail) => console.log(`PASS ${number}  ${detail}`);

async function open(path = '/', width = 1440, deviceMemory = 8) {
  const page = await browser.newPage({ viewport: { width, height: 1000 }, deviceScaleFactor: 1 });
  await page.route('**/*', route => route.request().url().startsWith(origin)
    ? route.continue() : route.abort());
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', entry => {
    if (missing.test(entry.text())) errors.push(entry.text());
  });
  await page.addInitScript(value => Object.defineProperty(navigator, 'deviceMemory', { value }), deviceMemory);
  await page.addInitScript(() => {
    window.audioLog = { created: 0, starts: [], interrupted: 0 };
    const NativeAudioContext = AudioContext;
    window.AudioContext = class extends NativeAudioContext {
      constructor() {
        super();
        window.audioLog.created++;
      }
      createOscillator() { return track(super.createOscillator(), 'tone'); }
      createBufferSource() { return track(super.createBufferSource(), 'noise'); }
    };
    function track(source, kind) {
      const start = source.start.bind(source);
      const stop = source.stop.bind(source);
      source.start = (...args) => {
        window.audioLog.starts.push(kind);
        return start(...args);
      };
      source.stop = (...args) => {
        if (!args.length) window.audioLog.interrupted++;
        return stop(...args);
      };
      return source;
    }
  });
  await page.goto(origin + path);
  await page.locator('#app[data-app-state=ok]').waitFor();
  await page.evaluate(() => {
    window.updates = [];
    const status = document.querySelector('#app > [role=status]');
    new MutationObserver(() => {
      if (status.textContent) window.updates.push(status.textContent);
    }).observe(status, { childList: true, subtree: true, characterData: true });
  });
  return page;
}

async function read(page) {
  const before = await page.evaluate(() => window.audit.reads);
  await page.getByTestId('file').setInputFiles(upload);
  await page.waitForFunction(previous => window.audit.reads === previous + 1, before);
  assert.equal(await state(page), 'reading');
}

async function ax(page) {
  const session = await page.context().newCDPSession(page);
  try {
    const { nodes } = await session.send('Accessibility.getFullAXTree');
    const byId = new Map(nodes.map(node => [node.nodeId, node]));
    const ordered = [];
    function visit(node) {
      if (!node.ignored) ordered.push(node);
      for (const id of node.childIds ?? []) if (byId.has(id)) visit(byId.get(id));
    }
    visit(nodes[0]);
    return ordered;
  } finally {
    await session.detach();
  }
}

async function selectSample(page, id) {
  await page.getByRole('combobox', { name: 'Sample chart' }).selectOption(id);
}

async function outsideOverflow(page) {
  return page.evaluate(() => ({
    width: document.documentElement.clientWidth,
    content: document.documentElement.scrollWidth,
    body: document.body.scrollWidth,
  }));
}

let origin;
try {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  origin = `http://127.0.0.1:${server.address().port}`;
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_BIN, headless: true });
  console.log(`Chromium ${browser.version()}`);

  const page = await open();
  const slider = page.getByTestId('point');
  const play = page.getByTestId('play');
  const tone = page.getByRole('checkbox', { name: 'Play a tone with each point' });
  const next = page.getByRole('button', { name: 'Next point' });
  assert.equal(await tone.isChecked(), true);
  assert.deepEqual(await audio(page), { created: 0, starts: [], interrupted: 0 });
  await tone.press('Space');
  assert.equal(await tone.isChecked(), false);
  await slider.press('ArrowRight');
  assert.match(await slider.getAttribute('aria-valuetext'), /Point 2 of 6, Q2, 0.4, verified/);
  await next.press('Enter');
  assert.equal(await slider.inputValue(), '3');
  assert.match(await page.locator('.point-nav [role=status]').textContent(), /Q3, could not verify/);
  await page.getByRole('button', { name: 'Previous point' }).press('Enter');
  assert.equal(await slider.inputValue(), '2');
  assert.deepEqual(await audio(page), { created: 0, starts: [], interrupted: 0 });
  await tone.press('Space');
  await slider.press('ArrowRight');
  await page.waitForFunction(() => window.audioLog.starts.length === 1);
  assert.deepEqual((await audio(page)).starts, ['noise']);
  await page.getByRole('button', { name: 'Previous point' }).press('Enter');
  await page.waitForFunction(() => window.audioLog.starts.length === 2);
  assert.deepEqual((await audio(page)).starts, ['noise', 'tone']);
  await play.press('Space');
  await slider.focus();
  await page.waitForFunction(() =>
    document.querySelectorAll('.pitch-mark.unverified')[0].classList.contains('selected'));
  assert.equal(await slider.inputValue(), '2');
  assert.match(await slider.getAttribute('aria-valuetext'), /Q2, 0.4, verified/);
  assert.equal(await page.locator('[data-testid=point]:focus').count(), 1);
  await page.getByRole('button', { name: 'Play the graph' }).waitFor();
  assert.equal(await slider.inputValue(), '2');
  assert.equal(await page.locator('.pitch-area .pitch-mark').nth(1).evaluate(mark => mark.classList.contains('selected')), true);
  pass(1, 'Native checkbox defaults on. Off: arrows and both step buttons read silently with no AudioContext. On: tone/noise. Full play moves the mark and preserves the range and its focus.');

  await play.press('Enter');
  await page.waitForFunction(() => window.audioLog.starts.length === 14);
  const fullStop = (await audio(page)).interrupted;
  await slider.press('Escape');
  assert.equal(await play.textContent(), 'Play the graph');
  assert.ok((await audio(page)).interrupted > fullStop);
  assert.equal(await slider.inputValue(), '2');
  await slider.press('ArrowLeft');
  const pointStop = (await audio(page)).interrupted;
  await slider.press('Escape');
  assert.ok((await audio(page)).interrupted > pointStop);
  assert.equal(await slider.inputValue(), '1');
  assert.match(await page.locator('#point-help').textContent(), /Escape stops the sound/);
  pass(2, 'Escape on the range immediately stops whole-graph playback and a point tone, preserving slider focus/value.');

  for (const [id, name] of Object.entries({ v04: 'Share of trips', h02: 'Pieces', m04: 'Percent full', m05: 'Million', x01: null })) {
    await selectSample(page, id);
    const sample = manifest.find(sample => sample.id === id);
    const nodes = await ax(page);
    assert.equal(await page.getByTestId('summary').textContent(), sample.presentation.summary);
    assert.equal(await page.locator('.chart-title').textContent(), sample.title);
    assert.ok(!nodes.some(node => node.role.value === 'image' && node.name?.value === sample.title));
    if (name) {
      assert.equal(await page.locator('.picture img').getAttribute('alt'), `Value axis: ${name}.`);
      assert.equal(await page.locator('.image-axis').textContent(), `Value axis: ${name}`);
      assert.ok(nodes.some(node => node.role.value === 'image' && node.name?.value === `Value axis: ${name}.`));
      assert.ok(nodes.some(node => node.role.value === 'columnheader' && node.name?.value === name));
      const tableRows = await page.getByTestId('table').locator('tbody tr').all();
      assert.equal(tableRows.length, sample.presentation.rows.length);
      for (const [index, row] of sample.presentation.rows.entries()) {
        const cells = tableRows[index].locator('td');
        if (row.value !== null) assert.equal(await cells.first().textContent(), row.value);
      }
    } else {
      assert.equal(await page.locator('.image-axis').count(), 0);
      assert.equal(await page.getByTestId('table').count(), 0);
    }
  }
  const fixture = await open('/audit.html');
  await read(fixture);
  await fixture.evaluate(() => window.audit.done('m05'));
  await fixture.getByTestId('table').waitFor();
  assert.equal(await fixture.getByText(axisNote, { exact: true }).count(), 1);
  assert.equal(await fixture.getByRole('columnheader', { name: 'Value', exact: true }).count(), 1);
  assert.equal(await fixture.locator('.picture img').getAttribute('alt'), '');
  pass(3, 'Axis labels match the four sample alternatives, captions and column headings. x01 has none. Upload shows one axis note and a Value column. Summary matches the manifest verbatim.');

  await selectSample(page, 'm05');
  const order = async () => (await ax(page))
    .filter(node => node.role.value === 'heading' && node.name?.value !== 'Hear What Matches')
    .map(node => node.name?.value);
  const headings = ['Verification', 'Pitch', 'Summary', 'Original chart', 'Add your own graph', 'Data table'];
  assert.deepEqual(await order(), headings);
  const nodes = await ax(page);
  assert.ok(nodes.findIndex(node => node.role.value === 'link' && node.name?.value === 'View data table')
    < nodes.findIndex(node => node.role.value === 'heading' && node.name?.value === 'Original chart'));
  assert.ok((await page.locator('.summary').boundingBox()).x < (await page.locator('.listen').boundingBox()).x);
  const top = async selector => (await page.locator(selector).boundingBox()).y;
  await page.setViewportSize({ width: 375, height: 1000 });
  assert.deepEqual(await order(), headings);
  const tops = await Promise.all(['.progress', '.listen', '.summary', '.original'].map(top));
  assert.deepEqual(tops, [...tops].sort((a, b) => a - b));
  pass(4, 'Summary and table link precede the original in Chromium AX. Desktop Summary stays left. At 375 px the visual order is count, Pitch, Summary, original.');

  await page.setViewportSize({ width: 320, height: 1000 });
  const missingCell = page.getByTestId('table').locator('tbody tr').nth(2).locator('td').first();
  const dash = missingCell.locator('[aria-hidden=true]');
  assert.equal(await dash.textContent(), '—');
  assert.equal(await dash.evaluate(node => {
    const range = document.createRange();
    range.selectNodeContents(node);
    return range.getClientRects().length;
  }), 1);
  assert.equal((await ax(page)).filter(node => node.role.value === 'cell' && node.name?.value === 'No verified value').length, 2);
  pass(5, 'At 320 px Q3 displays a one-line dash. Q3 and Q4 AX cells say No verified value.');

  await page.getByRole('link', { name: 'View data table' }).press('Enter');
  assert.equal(await focused(page).getAttribute('id'), 'data-table');
  const back = page.getByRole('link', { name: 'Back to summary' });
  assert.equal(await back.count(), 1);
  await back.press('Enter');
  assert.equal(await focused(page).getAttribute('id'), 'summary');
  await page.keyboard.press('Tab');
  assert.equal(await focused(page).textContent(), 'View data table');
  pass(6, 'Keyboard opens the table heading, returns to the Summary heading via its sole return link, then tabs to View data table.');

  const fresh = await open();
  assert.equal(await live(fresh).textContent(), '');
  assert.deepEqual(await readLog(fresh), []);
  await fresh.keyboard.press('Tab');
  const picker = fresh.getByRole('combobox', { name: 'Sample chart' });
  assert.equal(await focused(fresh).evaluate(node => node === document.querySelector('select')), true);
  // Native select keys differ between systems, so set the option while the control has focus.
  await picker.selectOption('v04');
  assert.equal(await picker.inputValue(), 'v04');
  await picker.selectOption('x01');
  assert.equal(await picker.inputValue(), 'x01');
  assert.equal(await focused(fresh).evaluate(node => node === document.querySelector('select')), true);
  assert.deepEqual(await readLog(fresh), [
    'Share of trips by mode. 5 of 5 points verified.',
    `Cost per unit (log scale). ${refused}`,
  ]);
  pass(7, 'Initial status is empty. Changing the selection keeps focus on Sample chart and writes one title plus count/refusal to status.');
  await fresh.close();

  await read(fixture);
  await clearLog(fixture);
  await fixture.evaluate(() => {
    window.originalHeading = document.activeElement;
    window.originalCancel = document.querySelector('.activity button');
    window.audit.stage('preflight');
  });
  assert.equal(await fixture.evaluate(() => document.activeElement === window.originalHeading &&
    window.originalHeading.textContent === 'Inspecting the chart'), true);
  assert.ok((await ax(fixture)).some(node => node.role.value === 'heading' &&
    node.name?.value === 'Reading the chart' && node.properties.some(entry => entry.name === 'focused' && entry.value.value)));
  await fixture.keyboard.press('Tab');
  await fixture.evaluate(() => window.audit.stage('ai'));
  await fixture.evaluate(() => window.audit.row());
  await fixture.evaluate(() => window.audit.stage('check'));
  assert.equal(await fixture.evaluate(() => document.activeElement === window.originalCancel &&
    document.querySelector('.activity h2') === window.originalHeading), true);
  assert.equal(await fixture.locator('.read-rows').textContent(), '2 rows read');
  assert.equal(await live(fixture).textContent(), 'Verifying points');
  assert.deepEqual(await readLog(fixture), ['Inspecting the chart', 'AI is reading the chart', 'Verifying points']);
  await read(fixture);
  assert.equal(await live(fixture).textContent(), '');
  assert.equal(await focused(fixture).textContent(), 'Reading chart text');
  pass(8, 'OCR→preflight keeps the focused heading and AX name. AI→check reuses the focused Cancel. Row updates only update the count. A new upload clears old status.');

  await fixture.evaluate(() => window.audit.ask());
  assert.equal(await state(fixture), 'confirm');
  const consent = fixture.getByRole('region', { name: 'Download the AI model?' });
  assert.equal(await consent.count(), 1);
  assert.equal(await focused(fixture).textContent(), 'Download the AI model?');
  await fixture.keyboard.press('Tab');
  const start = fixture.getByTestId('start');
  assert.equal(await focused(fixture).getAttribute('data-testid'), 'start');
  const size = await start.getAttribute('aria-describedby');
  assert.match(await fixture.locator(`#${size}`).textContent(), /about 329 MB/);
  assert.ok((await ax(fixture)).some(node => node.role.value === 'button' &&
    node.name?.value === 'Download and continue' && /about 329 MB/.test(node.description?.value)));
  assert.equal(await fixture.locator('#model-consent-memory').count(), 0);
  const small = await open('/audit.html', 375, 4);
  await read(small);
  await small.evaluate(() => { window.audit.stage('preflight'); window.audit.ask(); });
  const described = (await small.getByTestId('start').getAttribute('aria-describedby')).split(' ');
  assert.equal(described.length, 2);
  assert.match(await small.locator(`#${described[1]}`).textContent(), /may not have enough memory/);
  await small.close();
  pass(9, 'Consent is named Download the AI model? and the continue button includes the 329 MB explanation in AX. A 4 GB device also gets a memory warning.');

  await start.press('Enter');
  await fixture.keyboard.press('Tab');
  await clearLog(fixture);
  await fixture.evaluate(() => {
    window.modelPanel = document.querySelector('.activity');
    window.modelHeading = window.modelPanel.querySelector('h2');
    window.modelCancel = document.activeElement;
    window.audit.download();
  });
  assert.match(await fixture.locator('.download').textContent(), /40.0 MB received/);
  assert.deepEqual(await readLog(fixture), []);
  await fixture.evaluate(() => window.audit.stage('ai'));
  await fixture.evaluate(() => window.audit.row());
  await fixture.evaluate(() => window.audit.stage('check'));
  assert.deepEqual(await readLog(fixture), ['AI is reading the chart', 'Verifying points']);
  assert.equal(await fixture.evaluate(() => document.activeElement === window.modelCancel &&
    window.modelCancel.textContent === 'Cancel' && window.modelPanel.querySelector('h2') === window.modelHeading), true);

  async function outcome(kind, text, finish, inside, alreadyReading = false) {
    if (!alreadyReading) await read(fixture);
    if (!inside) await fixture.getByTestId('file').focus();
    await clearLog(fixture);
    await finish();
    await fixture.locator(`#app[data-app-state="${kind}"]`).waitFor();
    if (inside) {
      assert.ok((await ax(fixture)).some(node => node.role.value === 'heading' && node.name?.value.includes(text) &&
        node.properties.some(entry => entry.name === 'focused' && entry.value.value)));
      assert.equal(await live(fixture).textContent(), '');
      assert.deepEqual(await readLog(fixture), []);
    } else {
      assert.equal(await focused(fixture).getAttribute('data-testid'), 'file');
      assert.equal(await live(fixture).textContent(), text);
      assert.deepEqual(await readLog(fixture), [text]);
    }
  }
  await outcome('ok', '4 of 6 points verified.', () => fixture.evaluate(() => window.audit.done('m05')), true, true);
  for (const inside of [true, false]) {
    await outcome('ok', '5 of 5 points verified.', () => fixture.evaluate(() => window.audit.done('v04')), inside);
    await outcome('ok', '4 of 6 points verified.', () => fixture.evaluate(() => window.audit.done('m05')), inside);
    await outcome('none-verified', '0 of 6 points verified.', () => fixture.evaluate(() => window.audit.done('m05', true)), inside);
    await outcome('refused', refused, () => fixture.evaluate(() => window.audit.done('x01')), inside);
    // A declined chart shows no values, so the axis note would only distract.
    assert.equal(await fixture.getByText(axisNote, { exact: true }).count(), 0);
    assert.equal(await fixture.getByTestId('play').textContent(), 'Play the cue');
    await outcome('error', modelError, async () => {
      // Establish the stage before counting completion announcements.
      await fixture.evaluate(() => window.audit.stage('model'));
      await clearLog(fixture);
      await fixture.evaluate(() => window.audit.fail());
    }, inside);
  }
  pass(10, 'All/partial/zero/refused/model error: inside focus gets a named result heading with no status repeat. Outside focus stays on Choose image with one equivalent status.');

  await selectSample(fixture, 'h02');
  await read(fixture);
  await fixture.evaluate(() => window.audit.ask());
  await clearLog(fixture);
  await fixture.keyboard.press('Tab');
  await fixture.keyboard.press('Tab');
  assert.equal(await focused(fixture).textContent(), 'Cancel');
  await fixture.keyboard.press('Enter');
  assert.equal(await fixture.getByRole('combobox').inputValue(), 'h02');
  assert.equal(await state(fixture), 'ok');
  assert.equal(await fixture.locator('.chart-title').textContent(), 'Plastic found on the beach');
  assert.equal(await focused(fixture).evaluate(node => node === document.querySelector('select')), true);
  assert.deepEqual(await readLog(fixture), ['Download cancelled. Showing Plastic found on the beach.']);
  pass(11, 'Cancelling model consent restores the previous h02 sample and picker focus, with one named cancellation status.');

  assert.equal(await page.locator('.cue-label').textContent(), 'Unverified');
  assert.equal(await page.locator('.pitch-key').textContent(), 'Unverified point cue');
  pass(12, 'Pitch lane and legend identify the unverified-point cue.');
  assert.equal(await page.locator('.privacy').textContent(), 'Your image stays in this browser. Free to use.');
  pass(13, 'Free to use appears beside the browser privacy text.');

  await read(fixture);
  await fixture.evaluate(() => window.audit.row());
  assert.doesNotMatch(await fixture.locator('#app').evaluate(node => node.outerHTML), missing);
  assert.doesNotMatch(JSON.stringify(await ax(fixture)), missing);
  await fixture.evaluate(() => window.audit.done('m05'));
  await fixture.getByTestId('table').waitFor();
  assert.doesNotMatch(await fixture.locator('#app').evaluate(node => node.outerHTML), missing);
  assert.doesNotMatch(JSON.stringify(await ax(fixture)), missing);
  assert.deepEqual(errors, []);
  pass('view boundary', 'Injected unchecked name and value are absent from DOM, attributes, SVG, AX and console.');

  await mkdir(shots, { recursive: true });
  for (const width of [1440, 375, 320]) {
    const shot = await open('/', width);
    await shot.evaluate(async () => {
      await document.fonts.ready;
      await document.querySelector('.picture img').decode();
    });
    assert.deepEqual(await outsideOverflow(shot), { width, content: width, body: width });
    await shot.screenshot({ path: join(shots, `default-${width}.png`), fullPage: true });
    await shot.close();
  }

  await page.setViewportSize({ width: 320, height: 1000 });
  const contrasts = [];
  for (const palette of ['a', 'b', 'c']) {
    await page.goto(origin + '/?palette=' + palette);
    await page.getByTestId('table').waitFor();
    const contrast = await page.evaluate(() => {
      const colors = getComputedStyle(document.documentElement);
      const rgb = name => colors.getPropertyValue('--' + name).trim().slice(1).match(/../g)
        .map(value => parseInt(value, 16) / 255);
      const luminance = color => rgb(color).map(channel => channel <= 0.04045
        ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4)
        .reduce((sum, value, index) => sum + value * [0.2126, 0.7152, 0.0722][index], 0);
      const ratio = (text, background) => {
        const [dark, light] = [luminance(text), luminance(background)].sort((a, b) => a - b);
        return (light + 0.05) / (dark + 0.05);
      };
      const pairs = ['ink', 'muted', 'accent'].flatMap(text => ['bg', 'surface'].map(bg => [text, bg]));
      pairs.push(['on-accent', 'accent'], ['on-accent', 'ink']);
      const verificationColors = [...document.querySelectorAll('td .verification')].map(node => getComputedStyle(node).color);
      return { min: Math.min(...pairs.map(pair => ratio(...pair))),
        badgeTextUsesInk: verificationColors.every(color => color === getComputedStyle(document.body).color) };
    });
    assert.ok(contrast.min >= 4.5 && contrast.badgeTextUsesInk, `Palette ${palette}`);
    contrasts.push(`${palette} ${contrast.min.toFixed(2)}:1`);
    await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
    await page.evaluate(() => document.fonts.ready);
    for (const id of ['m05', 'v04', 'h02', 'm04', 'x01']) {
      await selectSample(page, id);
      const image = page.locator('.picture img');
      await image.evaluate(node => node.decode());
      assert.deepEqual(await outsideOverflow(page), { width: 320, content: 320, body: 320 }, `Palette ${palette}, ${id}`);
      if (id === 'm05') {
        const [low, cue, ticks] = await Promise.all(['.low', '.cue-label', '.pitch-ticks']
          .map(selector => page.locator(selector).boundingBox()));
        assert.ok(low.y + low.height <= cue.y && cue.y + cue.height <= ticks.y);
      }
    }
  }
  await fixture.setViewportSize({ width: 320, height: 1000 });
  await fixture.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
  await read(fixture);
  assert.deepEqual(await outsideOverflow(fixture), { width: 320, content: 320, body: 320 });
  await fixture.evaluate(() => window.audit.ask());
  assert.deepEqual(await outsideOverflow(fixture), { width: 320, content: 320, body: 320 });
  await fixture.getByTestId('start').press('Enter');
  await fixture.evaluate(() => window.audit.fail());
  await fixture.locator('#app[data-app-state=error]').waitFor();
  assert.deepEqual(await outsideOverflow(fixture), { width: 320, content: 320, body: 320 });
  assert.deepEqual(errors, []);
  pass('reflow', 'No document overflow at 320 px and 200% root text across samples, palettes and upload reading/consent/error.');
  pass('contrast', `Minimum text contrast by palette: ${contrasts.join(', ')}. Table verification text uses ink.`);
} finally {
  await browser?.close();
  server.close();
}
