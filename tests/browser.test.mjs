// Plays the site in Chromium. Start the server first (python3 server.py), then: node --test tests/browser.test.mjs
// Needs Playwright (npm install playwright); without it these tests are skipped.
import {describe, test, before, after} from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';

const base = process.env.OCTOPI_URL || 'http://127.0.0.1:8765/';
let playwright;
try { playwright = createRequire(import.meta.url)('playwright'); } catch { /* skipped below */ }
const {chromium, devices} = playwright || {};
const PAGES = ['index.html', 'demo.html', 'garden.html', 'workshop.html', 'projects.html', 'welcome.html', 'account.html', 'about.html'];

describe('the site in a browser', {skip: !playwright && 'Playwright is not installed', concurrency: 3}, () => {
  let browser;
  before(async () => { browser = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']}); });
  after(() => browser?.close());

  // A signed-in visitor with an optional starting state, and nothing from outside the site.
  async function visit(path, {phone, local = {}, session = {}, wait = 3500, script} = {}) {
    const context = await browser.newContext(phone ? devices['iPhone 13'] : {viewport: {width: 1280, height: 760}});
    await context.route(url => !url.href.startsWith(base) && !/^(data|blob):/.test(url.href), route => route.abort());
    await context.addInitScript(([localItems, sessionItems]) => {
      if (window.top !== window || sessionStorage.getItem('test-ready')) return;
      sessionStorage.setItem('test-ready', 'yes');
      for (const [key, value] of Object.entries(localItems)) localStorage.setItem(key, value);
      for (const [key, value] of Object.entries(sessionItems)) sessionStorage.setItem(key, value);
    }, [{'octopi-account-v1': JSON.stringify({id: 'local-test', name: 'Tester', provider: 'local', created: 1}), 'octopi-intro-seen': 'yes', ...local}, session]);
    if (script) await context.addInitScript(script);
    const page = await context.newPage(), errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => { if (message.type() === 'error' && !/ERR_FAILED/.test(message.text())) errors.push(message.text()); });
    page.on('response', response => { if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`); });
    await page.goto(base + path);
    await page.waitForTimeout(wait);
    return {page, errors, close: () => context.close()};
  }
  const PANEL = 'panel.html?embedded=1&unified=1&overlay=1&mode=';
  const finished = page => page.waitForFunction(() => !document.getElementById('synthesis').hidden && !document.body.classList.contains('busy'), null, {timeout: 45000});
  const speakers = page => page.$$eval('.message .bubble-top b', names => names.map(name => name.textContent));

  for (const path of PAGES) {
    test(`${path} loads cleanly and fits a phone`, async () => {
      const {page, errors, close} = await visit(path, {phone: true});
      assert.deepEqual(errors, []);
      assert.equal(await page.evaluate(() => Math.max(0, document.documentElement.scrollWidth - innerWidth)), 0);
      await close();
    });
  }

  test('the clay animation reaches the graphics shader', async () => {
    const {page, close} = await visit('workshop.html', {wait: 6000, script: () => {
      window.waves = 0;
      const {shaderSource} = WebGL2RenderingContext.prototype;
      WebGL2RenderingContext.prototype.shaderSource = function record(shader, text) { if (text.includes('gl_Position')) window.waves = Math.max(window.waves, (text.match(/sin\(|cos\(/g) || []).length); return shaderSource.call(this, shader, text); };
    }});
    // Without the arm and face movement the busiest vertex shader has 17.
    assert.ok(await page.evaluate(() => window.waves) > 40);
    await close();
  });

  test('a panel of two finishes all four rounds', async () => {
    const {page, close} = await visit(`${PANEL}chat`, {session: {'panel-expert-size': '2', 'panel-lead': 'leader', 'panel-question': 'Pilot AR?'}});
    await finished(page);
    assert.deepEqual(await speakers(page), Array(4).fill(['Education Leader', 'Researcher']).flat());
    await close();
  });

  test('Documents uses the editors and the chosen method', async () => {
    const {page, close} = await visit(`${PANEL}chat`, {session: {'panel-doc-method': 'pipeline', 'panel-question': 'We are first. It costs $5.'}});
    await finished(page);
    assert.deepEqual(await speakers(page), ['Lead Editor', 'Fact Checker', 'Copy Editor', 'Audience & Accessibility']);
    await close();
  });

  // Live runs against a stand-in provider: the right people are asked, the stated number of times.
  const live = {'octopi-provider-keys-v1': JSON.stringify({navigator: 'test', tavily: 'test', model: 'test-model'})};
  const standIn = async (page, asked) => page.route('**/api/**', async route => {
    const path = new URL(route.request().url()).pathname, body = route.request().postDataJSON?.() || {};
    asked.push({path, body});
    const replies = {'/api/search': {results: [{title: 'Source', url: 'https://example.com/a', content: 'Text'}]}, '/api/extract': {results: []}, '/api/status': {navigator: false, tavily: false}, '/api/chat': {text: /Return JSON only/.test(body.messages?.[0].content) ? '{"plan":"A plan","queries":["one"]}' : 'A reply [1] and [9].'}};
    await route.fulfill({json: replies[path] || {}});
  });
  for (const [name, session, calls] of [['one expert', {'panel-expert-size': '1'}, 1], ['two experts', {'panel-expert-size': '2'}, 9], ['four experts', {'panel-expert-size': '4'}, 17], ['Guided Co-Write', {'panel-doc-method': 'guided'}, 6], ['Roundtable', {'panel-doc-method': 'roundtable'}, 9]]) {
    test(`a live run with ${name} asks the model ${calls} times`, async () => {
      const {page, close} = await visit(`${PANEL}chat`, {local: live, session: {...session, 'panel-question': 'The draft or question'}, wait: 300}), asked = [];
      await page.evaluate(() => document.getElementById('stop').click());
      await standIn(page, asked);
      await page.waitForFunction(() => !document.getElementById('run').disabled);
      await page.evaluate(() => document.getElementById('run').click());
      await finished(page);
      const chats = () => asked.filter(call => call.path === '/api/chat');
      assert.equal(chats().length, calls);
      assert.match(await page.textContent('#tavilyKey ~ .hint'), new RegExp(`uses ${calls} model request`));
      if (session['panel-doc-method'] === 'guided') {
        await page.evaluate(() => { document.getElementById('followup').value = 'Make it shorter'; document.getElementById('followForm').requestSubmit(); });
        await page.waitForFunction(() => document.body.classList.contains('busy'));
        await finished(page);
        assert.match(chats().at(-1).body.messages[1].content, /Make it shorter.*The draft or question/s);
      }
      await close();
    });
  }

  test('live research after the example starts clean and drops citations it cannot match', async () => {
    const {page, close} = await visit(`${PANEL}research`, {local: live, session: {'panel-question': 'My question'}, wait: 500}), asked = [];
    await standIn(page, asked);
    await page.evaluate(() => document.getElementById('demo').click());
    await finished(page);
    await page.evaluate(() => document.getElementById('run').click());
    await page.waitForFunction(() => !document.getElementById('planReview').hidden);
    await page.evaluate(() => document.getElementById('approvePlan').click());
    await page.waitForFunction(() => document.body.classList.contains('busy'));
    await finished(page);
    assert.equal(asked.filter(call => call.path === '/api/chat').length, 6);
    assert.ok(!JSON.stringify(asked).includes('WORKED EXAMPLE'));
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('deepsea-research-v1')).map(record => [record.kind, record.question]));
    assert.deepEqual(saved, [['Live research', 'My question'], ['Demo research', 'How do you build AI agents that do research people can trust?']]);
    assert.match(await page.textContent('#summaryText'), /\[1\] and \[citation unavailable\]/);
    await close();
  });

  test('reopened live research is not called a demo', async () => {
    const record = {id: 'research-1', question: 'Q', kind: 'Live research', mode: 'research', summary: 'Answer [1]', sources: [{title: 'S', url: 'https://example.com', content: 'c'}], discussion: [{expert: 'Reviewer', text: 'Checked.', round: 1}]};
    const {page, close} = await visit(`${PANEL}research`, {local: {'deepsea-research-v1': JSON.stringify([record])}, session: {'panel-resume': 'research-1'}, wait: 1500});
    assert.equal(await page.textContent('.message .bubble-top span'), 'Round 1');
    await close();
  });

  test('the demo plays to a cited report that can be saved', async () => {
    const {page, errors, close} = await visit('demo.html', {wait: 2500});
    await page.evaluate(() => { for (let i = 0; i < 60; i += 1) document.getElementById('next').click(); document.getElementById('saveReport').click(); });
    assert.equal(await page.$$eval('#report ol li', items => items.length), 18);
    assert.match(await page.textContent('#reportStatus'), /^Saved/);
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('deepsea-research-v1'))[0].kind), 'Demo research');
    assert.deepEqual(errors, []);
    await close();
  });
});
