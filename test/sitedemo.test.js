// The "Try it" demo on the web page: Claude must see only what the visitor shared. Runs in a real browser;
// skips without Playwright, like the panel suites.
const fs = require('fs'), path = require('path'), os = require('os');
const pw = require('./harness/playwright');
if (!pw) { console.log('SKIP Playwright is not installed'); process.exit(0); }
let failed = 0;
const check = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) failed++; };

(async () => {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'cb-demo-'));
  const r = require('child_process').spawnSync(process.execPath, [path.join(__dirname, '../scripts/build-site.js'), out], { encoding: 'utf8', env: { ...process.env, GOATCOUNTER_CODE: '' } });
  check(r.status === 0, 'the page builds');
  const browser = await pw.chromium.launch();
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    await page.goto('file://' + path.join(out, 'index.html'));
    const view = () => page.locator('.cview').innerText();

    check(await page.locator('#try').isVisible(), 'the demo shows when JavaScript runs');
    check(/t1\s+waiting[\s\S]*q1\s+waiting/.test(await view()), 'at the start Claude sees everything as waiting');

    await page.locator('textarea[data-id="t1"]').fill('secret draft note');
    await page.locator('input[data-act="tick"][data-id="t1"]').check();
    check(!/done|secret/.test(await view()), 'a ticked task with a note is still hidden from Claude until it is shared');

    await page.locator('[data-act="share"][data-id="t1"]').first().click();
    let v = await view();
    check(/t1\s+done[\s\S]*not read yet/.test(v) && v.includes('secret draft note'), 'sharing shows the task and its note to Claude, not read yet');
    check(/t2\s+waiting/.test(v), 'other tasks stay hidden');

    await page.locator('[data-act="takeback"][data-id="t1"]').click();
    check(/t1\s+waiting/.test(await view()) && !(await view()).includes('secret draft note'), 'Take back hides it again');

    await page.locator('[data-act="open"][data-id="q1"]').click();
    check(await page.locator('[data-act="share"][data-id="q1"]').isDisabled(), 'Share answer is off until an option is picked');
    await page.locator('input[data-act="pick"][value="Stripe"]').check();
    await page.locator('[data-act="share"][data-id="q1"]').click();
    check(/q1\s+answered: Stripe/.test(await view()), 'a shared answer shows what you picked');

    await page.locator('[data-act="send"]').click();
    check(/Got q1 \(Stripe\)/.test(await page.locator('.creply').innerText()) && !/not read yet/.test(await view()), 'Send now makes Claude read what was shared');
    check(!(await page.locator('[data-act="takeback"]').count()), 'a task Claude has read can no longer be taken back');

    await page.locator('[data-act="reset"]').click();
    check(/t1\s+waiting[\s\S]*q1\s+waiting/.test(await view()), 'Start over resets the demo');

    // The live region for screen readers outlives every redraw, and says what happened.
    const live = page.locator('#demo-status');
    check((await live.getAttribute('aria-live')) === 'polite' && (await live.innerText()).includes('start over') === false, 'a polite live region sits outside the redrawn demo');
    await page.locator('[data-act="open"][data-id="t1"]').click();
    await page.locator('input[data-act="tick"][data-id="t1"]').check();
    await page.locator('[data-act="share"][data-id="t1"]').first().click();
    await page.waitForTimeout(150);
    check(/t1 shared as done/.test(await live.innerText()), 'sharing is announced');
    check((await page.locator('.cview').getAttribute('aria-live')) === null, 'the redrawn pane is not itself a live region');
    check(await page.locator('#nav-try').isVisible(), 'the \"Try it\" menu link shows when JavaScript runs');

    // Copy buttons and the release bar.
    check(await page.locator('#announce').isVisible(), 'the release bar shows');
    await page.locator('#announce-close').click();
    await page.reload();
    check(!(await page.locator('#announce').isVisible()), 'a dismissed release bar stays away');
    check(errors.length === 0, 'no errors in the console' + (errors.length ? ': ' + errors.join(' | ') : ''));

    // With JavaScript off, the demo stays out of sight instead of showing an empty box.
    const ctx = await browser.newContext({ javaScriptEnabled: false });
    const plain = await ctx.newPage();
    await plain.goto('file://' + path.join(out, 'index.html'));
    check(!(await plain.locator('#try').isVisible()), 'without JavaScript the demo is hidden');
    check(!(await plain.locator('#nav-try').isVisible()), 'without JavaScript the "Try it" menu link is hidden too');
    check(await plain.locator('#install').isVisible(), 'without JavaScript the install section still shows');
  } finally {
    await browser.close();
    fs.rmSync(out, { recursive: true, force: true });
  }
  console.log(failed ? `\n${failed} FAILED` : '\nALL PASS');
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.log('FAIL ' + (e.stack || e)); process.exit(1); });
