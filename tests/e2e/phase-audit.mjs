import { chromium } from 'playwright-core';
import AxeBuilder from '@axe-core/playwright';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const ARTIFACT_DIR =
  'C:\\Users\\hp\\.gemini\\antigravity\\brain\\9b227da9-394a-4346-96d0-b66f63de945c\\screenshots';
fs.mkdirSync(ARTIFACT_DIR, { recursive: true });

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const PHASE = process.argv[2] || 'phase-a';
const BASE_URL = 'http://127.0.0.1:5173';

async function waitForServer(url, timeoutMs = 30000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 400));
  }
  throw new Error(`Timed out waiting for ${url}`);
}

async function runAudit(page, label, urlPath) {
  await page.goto(`${BASE_URL}${urlPath}`, { waitUntil: 'networkidle' });
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();

  const overflow = await page.evaluate(() => {
    return document.documentElement.scrollWidth > window.innerWidth;
  });

  if (results.violations.length > 0) {
    console.error(`AXE VIOLATIONS [${label}]:`, JSON.stringify(results.violations, null, 2));
  } else {
    console.log(`AXE PASS [${label}]: 0 violations`);
  }

  if (overflow) {
    console.error(`OVERFLOW DETECTED [${label}]: scrollWidth > innerWidth`);
  } else {
    console.log(`LAYOUT PASS [${label}]: no horizontal overflow`);
  }

  return { violations: results.violations.length, overflow };
}

async function main() {
  const isWin = process.platform === 'win32';
  const serverProc = spawn(isWin ? 'npm.cmd' : 'npm', ['run', 'dev'], {
    cwd: process.cwd(),
    stdio: 'pipe',
    shell: isWin,
  });

  let serverLogs = '';
  serverProc.stdout.on('data', (d) => (serverLogs += d.toString()));
  serverProc.stderr.on('data', (d) => (serverLogs += d.toString()));

  let browser;
  let totalFailures = 0;

  try {
    await waitForServer(BASE_URL);
    try {
      await waitForServer('http://127.0.0.1:3001/api/health', 10000);
    } catch {
      // Phase A might not have API yet if dev:web only
    }

    browser = await chromium.launch({
      executablePath: CHROME_PATH,
      headless: true,
    });

    // 1. Desktop Light Mode
    const desktopCtx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await desktopCtx.newPage();

    const routes =
      PHASE === 'phase-a' || PHASE === 'phase-b'
        ? ['/']
        : PHASE === 'phase-c'
        ? ['/', '/recipes', '/recipes/spinach-egg-fried-rice']
        : PHASE === 'phase-1'
        ? ['/', '/recipes', '/plan', '/community', '/favorites']
        : ['/', '/recipes', '/recipes/spinach-egg-fried-rice', '/community', '/account'];

    for (const r of routes) {
      const slug = r === '/' ? 'home' : r.replaceAll('/', '_').replace(/^_/, '');
      const res = await runAudit(page, `${PHASE}-desktop-light-${slug}`, r);
      if (res.violations > 0 || res.overflow) totalFailures++;
      await page.screenshot({
        path: path.join(ARTIFACT_DIR, `${PHASE}-desktop-light-${slug}.png`),
        fullPage: true,
      });
    }

    // Keyboard navigation & Phase B interactive ingredient smoke test on Home
    await page.goto(`${BASE_URL}/`, { waitUntil: 'networkidle' });
    await page.keyboard.press('Tab');
    const firstFocused = await page.evaluate(() => document.activeElement?.textContent?.trim());
    console.log('KEYBOARD first Tab focus:', firstFocused);

    if (PHASE !== 'phase-a') {
      const combobox = page.getByRole('combobox');
      await combobox.focus();
      await combobox.fill('spinach');
      await page.keyboard.press('Enter');
      await combobox.fill('egg');
      await page.keyboard.press('Enter');
      const starBtn = page.getByRole('button', { name: /mark spinach to use up first/i });
      await starBtn.focus();
      await page.keyboard.press('Enter');
      const ctaLink = page.getByRole('link', { name: /see \d+ recipe/i });
      const ctaText = await ctaLink.textContent();
      console.log('PHASE B live CTA after keyboard entry:', ctaText?.trim());
      await page.screenshot({
        path: path.join(ARTIFACT_DIR, `${PHASE}-desktop-light-workbench.png`),
        fullPage: true,
      });

      if (PHASE === 'phase-1') {
        const moreBtn = page.getByRole('button', { name: /^more$/i });
        await moreBtn.focus();
        await page.keyboard.press('Enter');
        await page.getByRole('link', { name: /favorites/i }).waitFor();
        await page.screenshot({
          path: path.join(ARTIFACT_DIR, `phase-1-desktop-kitchen-menu.png`),
          fullPage: false,
        });
        await page.keyboard.press('Escape');

        const langBtn = page.getByRole('button', { name: /switch language/i });
        await langBtn.focus();
        await page.keyboard.press('Enter');
        const langAttr = await page.evaluate(() => document.documentElement.lang);
        console.log('PHASE 1 language after Enter:', langAttr);
        await page.getByRole('heading', { name: /cocina hoy/i }).waitFor();
        await page.screenshot({
          path: path.join(ARTIFACT_DIR, `phase-1-desktop-es-home.png`),
          fullPage: true,
        });
        await page.getByRole('button', { name: /cambiar idioma/i }).click();
      }

      if (PHASE === 'phase-c' || PHASE === 'phase-d' || PHASE === 'phase-e') {
        await ctaLink.click();
        await page.waitForURL('**/recipes');
        await page.getByRole('button', { name: 'Vegetarian' }).click();
        await page.screenshot({
          path: path.join(ARTIFACT_DIR, `${PHASE}-desktop-light-matched-recipes.png`),
          fullPage: true,
        });

        await page.getByRole('link', { name: /spinach egg fried rice/i }).click();
        await page.waitForURL('**/recipes/spinach-egg-fried-rice');
        await page.getByRole('button', { name: /increase servings/i }).click();
        await page.getByRole('button', { name: /start step-by-step cooking mode/i }).click();
        const modalAxe = await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
          .analyze();
        console.log('AXE PASS [cooking-mode]:', modalAxe.violations.length, 'violations');
        if (modalAxe.violations.length > 0) totalFailures++;
        await page.screenshot({
          path: path.join(ARTIFACT_DIR, `${PHASE}-desktop-light-cooking-mode.png`),
          fullPage: false,
        });
        await page.keyboard.press('ArrowRight');
        await page.keyboard.press('Escape');
      }

      if (PHASE === 'phase-d' || PHASE === 'phase-e') {
        await page.goto(`${BASE_URL}/account`, { waitUntil: 'networkidle' });
        await page.getByRole('button', { name: /try as maya/i }).click();
        await page.getByRole('heading', { name: /hello, maya/i }).waitFor();
        await page.screenshot({
          path: path.join(ARTIFACT_DIR, `${PHASE}-desktop-light-account-signedin.png`),
          fullPage: true,
        });

        await page.goto(`${BASE_URL}/community`, { waitUntil: 'networkidle' });
        await page.getByRole('button', { name: /helpful/i }).first().click();
        await page.getByRole('button', { name: /comment/i }).first().click();
        await page.screenshot({
          path: path.join(ARTIFACT_DIR, `${PHASE}-desktop-light-community-active.png`),
          fullPage: true,
        });

        await page.goto(`${BASE_URL}/account`, { waitUntil: 'networkidle' });
        await page.getByRole('button', { name: /sign out/i }).click();
      }

      if (PHASE === 'phase-e') {
        // Test 200% text scaling + reduced motion on Home & Recipes
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await page.goto(`${BASE_URL}/`, { waitUntil: 'networkidle' });
        await page.evaluate(() => {
          document.documentElement.style.fontSize = '32px';
        });
        const zoomOverflow = await page.evaluate(
          () => document.documentElement.scrollWidth > window.innerWidth
        );
        console.log('200% TEXT ZOOM overflow:', zoomOverflow);
        if (zoomOverflow) totalFailures++;
        await page.screenshot({
          path: path.join(ARTIFACT_DIR, `phase-e-desktop-200pct-zoom.png`),
          fullPage: true,
        });
        await page.evaluate(() => {
          document.documentElement.style.fontSize = '';
        });

        // Test "No matches" single-ingredient unlock flow
        await page.goto(`${BASE_URL}/`, { waitUntil: 'networkidle' });
        const clearBtn = page.getByRole('button', { name: /clear all/i });
        if (await clearBtn.isVisible()) await clearBtn.click();
        const box = page.getByRole('combobox');
        await box.fill('vinegar');
        await page.keyboard.press('Enter');
        await page.getByRole('link', { name: /see \d+ recipe/i }).click();
        await page.waitForURL('**/recipes');
        await page.getByRole('button', { name: 'Vegan' }).click();
        await page.getByRole('button', { name: 'Gluten-free' }).click();
        await page.getByRole('button', { name: /15 min or less/i }).click();
        const noMatchHeading = page.getByRole('heading', { name: /no exact matches yet/i });
        if (await noMatchHeading.isVisible()) {
          console.log('NO-MATCHES unlock state verified');
          await page.screenshot({
            path: path.join(ARTIFACT_DIR, `phase-e-desktop-no-matches.png`),
            fullPage: true,
          });
        }

        // Test Report + Moderator Queue flow
        await page.goto(`${BASE_URL}/community`, { waitUntil: 'networkidle' });
        await page.getByRole('button', { name: /report/i }).first().click();
        await page.getByPlaceholder(/spam link/i).fill('Test report for Phase E verification');
        await page.getByRole('button', { name: /send report/i }).click();
        await page.getByText(/moderators will review/i).waitFor();

        await page.goto(`${BASE_URL}/account`, { waitUntil: 'networkidle' });
        await page.getByRole('button', { name: /try as chef jordan/i }).click();
        await page.getByRole('heading', { name: /moderation queue/i }).waitFor();
        await page.screenshot({
          path: path.join(ARTIFACT_DIR, `phase-e-desktop-moderator-queue.png`),
          fullPage: true,
        });
        await page.getByRole('button', { name: /keep post/i }).first().click();
        await page.getByText(/no open community reports/i).waitFor();
        await page.getByRole('button', { name: /sign out/i }).click();
        console.log('MODERATOR QUEUE workflow verified');
      }
    }

    // Toggle dark mode via keyboard
    await page.getByRole('button', { name: /switch to dark mode/i }).focus();
    await page.keyboard.press('Enter');
    const themeAttr = await page.evaluate(() => document.documentElement.getAttribute('data-theme'));
    console.log('KEYBOARD theme after Enter:', themeAttr);

    for (const r of routes) {
      const slug = r === '/' ? 'home' : r.replaceAll('/', '_').replace(/^_/, '');
      const res = await runAudit(page, `${PHASE}-desktop-dark-${slug}`, r);
      if (res.violations > 0 || res.overflow) totalFailures++;
      if (r === '/' || r === '/recipes') {
        await page.screenshot({
          path: path.join(ARTIFACT_DIR, `${PHASE}-desktop-dark-${slug}.png`),
          fullPage: true,
        });
      }
    }
    await desktopCtx.close();

    // 2. Mobile 375px Light Mode
    const mobileCtx = await browser.newContext({ viewport: { width: 375, height: 812 } });
    const mPage = await mobileCtx.newPage();
    for (const r of routes) {
      const slug = r === '/' ? 'home' : r.replaceAll('/', '_').replace(/^_/, '');
      const res = await runAudit(mPage, `${PHASE}-mobile-light-${slug}`, r);
      if (res.violations > 0 || res.overflow) totalFailures++;
      await mPage.screenshot({
        path: path.join(ARTIFACT_DIR, `${PHASE}-mobile-light-${slug}.png`),
        fullPage: true,
      });
    }
    await mobileCtx.close();

    console.log(`AUDIT COMPLETE. Total failures: ${totalFailures}`);
    if (totalFailures > 0) process.exitCode = 1;
  } catch (err) {
    console.error('Audit script error:', err);
    console.error('Server logs:\n', serverLogs);
    process.exitCode = 1;
  } finally {
    if (browser) await browser.close();
    if (isWin && serverProc.pid) {
      await Promise.race([
        new Promise((resolve) => {
          const killer = spawn('taskkill', ['/pid', String(serverProc.pid), '/f', '/t']);
          killer.on('close', resolve);
          killer.on('error', resolve);
        }),
        new Promise((resolve) => setTimeout(resolve, 2000)),
      ]);
    } else {
      serverProc.kill('SIGTERM');
    }
    process.exit(process.exitCode ?? 0);
  }
}

main();
