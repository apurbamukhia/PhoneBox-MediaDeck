const { test, expect } = require('@playwright/test');

const track = (extra = {}) => ({
  app: 'Spotify', title: 'Track', artist: 'Artist', album: '', playing: true,
  posMs: 10000, durMs: 180000, canSeek: true, ageMs: 0, players: 2, playerIndex: 0,
  ...extra,
});

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    const config = JSON.stringify({
      night: { enabled: false }, rules: [], shortcuts: [],
      pages: [{ id: 'media-app-picker', title: 'Media', widgets: [{
        id: 'media', type: 'media', x: 0, y: 0, w: 12, h: 6,
        options: { volume: false },
      }] }],
    });
    localStorage.setItem('cfg', config);
    localStorage.setItem('pb-demo-config', config);
  });
  await page.goto('/panel/');
  await expect(page.locator('[data-id="media-app-picker"] .w-media')).toBeVisible();
  await page.evaluate(() => {
    window.onAppPause(true);
    window.__mediaCalls = [];
    window.__mediaLaunchCalls = [];
    const original = window.fetch.bind(window);
    window.fetch = (url, opts = {}) => {
      const path = String(url);
      if (path.includes('/media/apps')) return Promise.resolve(new Response(JSON.stringify({
        apps: [{ key: 'Spotify.exe', name: 'Spotify' }, { key: 'chrome', name: 'Chrome' }],
      }), { headers: { 'Content-Type': 'application/json' } }));
      if (path.includes('/media/installed-apps')) return Promise.resolve(new Response(JSON.stringify({
        supported: true, apps: [{ id: 'vlc-shortcut-id', name: 'VLC' }],
      }), { headers: { 'Content-Type': 'application/json' } }));
      if (path.includes('/media/launch')) {
        window.__mediaLaunchCalls.push({ url: path, method: opts.method });
        return Promise.resolve(new Response(JSON.stringify({ ok: true }), { headers: { 'Content-Type': 'application/json' } }));
      }
      if (path.includes('/media/select-app')) {
        window.__mediaCalls.push({ url: path, method: opts.method });
        return Promise.resolve(new Response(JSON.stringify({ ok: true, media: {
          app: 'Chrome', title: 'Browser video', artist: '', album: '', playing: true,
          posMs: 5000, durMs: 60000, canSeek: true, players: 2, playerIndex: 1,
        } }), { headers: { 'Content-Type': 'application/json' } }));
      }
      return original(url, opts);
    };
  });
  await page.evaluate(async () => {
    const main = await import('/panel/main.js');
    main.applyState({ ts: 9e12, evSeq: 0, media: trackForTest() });
    function trackForTest() {
      return { app: 'Spotify', title: 'Track', artist: 'Artist', album: '', playing: true,
        posMs: 10000, durMs: 180000, canSeek: true, ageMs: 0, players: 2, playerIndex: 0 };
    }
  });
});

test('tap app counter to select an exact computer media app, independent of volume setting', async ({ page }) => {
  const root = page.locator('[data-id="media-app-picker"]');
  const counter = root.locator('.m-players');
  await expect(counter).toBeVisible();
  await counter.click();
  const picker = root.locator('.m-app-picker');
  await expect(picker).toBeVisible();
  await expect(picker.locator('option')).toHaveCount(4);
  await picker.selectOption('chrome');
  await expect.poll(() => page.evaluate(() => window.__mediaCalls)).toHaveLength(1);
  const calls = await page.evaluate(() => window.__mediaCalls);
  expect(calls[0].method).toBe('POST');
  expect(new URL(calls[0].url, 'http://localhost').searchParams.get('key')).toBe('chrome');
  await expect(root.locator('.m-app-name')).toHaveText('Chrome');
});


test('installed app selection launches the chosen app instead of selecting another media session', async ({ page }) => {
  const root = page.locator('[data-id="media-app-picker"]');
  await root.locator('.m-players').click();
  const picker = root.locator('.m-app-picker');
  await expect(picker.locator('option')).toHaveCount(4);
  await picker.selectOption('launch:vlc-shortcut-id');
  await expect.poll(() => page.evaluate(() => window.__mediaLaunchCalls)).toHaveLength(1);
  const calls = await page.evaluate(() => window.__mediaLaunchCalls);
  expect(calls[0].method).toBe('POST');
  expect(new URL(calls[0].url, 'http://localhost').searchParams.get('id')).toBe('vlc-shortcut-id');
  await expect(root.locator('.m-app-name')).toHaveText('Spotify');
});

test('app picker stays available when no media session is active so installed apps can still be launched', async ({ page }) => {
  await page.evaluate(async () => {
    const main = await import('/panel/main.js');
    main.applyState({ ts: 9e12, evSeq: 1, media: null });
  });
  const root = page.locator('[data-id="media-app-picker"]');
  await expect(root.locator('.m-title')).toHaveText('Nothing playing');
  const counter = root.locator('.m-players');
  await expect(counter).toBeVisible();
  await counter.click();
  const picker = root.locator('.m-app-picker');
  await expect(picker).toBeVisible();
  await picker.selectOption('launch:vlc-shortcut-id');
  await expect.poll(() => page.evaluate(() => window.__mediaLaunchCalls)).toHaveLength(1);
});
