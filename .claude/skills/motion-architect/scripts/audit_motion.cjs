#!/usr/bin/env node
// Audita el movimiento de una página. No modifica nada.
// Uso: node audit_motion.cjs <archivo.html | URL> [--shots carpeta]
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');

const args = process.argv.slice(2);
const si = args.indexOf('--shots');
const shots = si >= 0 ? args.splice(si, 2)[1] : null;
const target = args[0];
if (!target || (si >= 0 && !shots)) {
  console.error('Uso: node audit_motion.cjs <archivo.html | URL> [--shots carpeta]');
  process.exit(2);
}
let chromium;
try { ({ chromium } = require('playwright')); } catch {
  console.error('Playwright no está disponible: revisa las reglas de SKILL.md a mano.');
  process.exit(2);
}
const url = /^https?:/.test(target) ? target : pathToFileURL(path.resolve(target)).href;

// Se ejecuta en la página.
function inspect() {
  const name = (el) => {
    const parts = [];
    for (let n = el; n && n !== document.documentElement && parts.length < 4; n = n.parentElement) {
      if (n.id) { parts.unshift('#' + n.id); break; }
      const cls = typeof n.className === 'string' ? n.className.trim().split(/\s+/)[0] : '';
      const nth = n.parentElement ? [...n.parentElement.children].indexOf(n) + 1 : 1;
      parts.unshift(n.tagName.toLowerCase() + (cls ? '.' + cls : '') + `:nth-child(${nth})`);
    }
    return parts.join(' > ');
  };
  const ms = (s) => parseFloat(s) * (s.trim().endsWith('ms') ? 1 : 1000);
  const layout = /^(width|height|top|left|right|bottom|margin|padding|inset|font-size|max-height|max-width)/;
  const moves = /^(all|transform|translate|scale|rotate)$/;
  const kebab = (s) => s.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase());
  const out = { hidden: [], infinite: [], layout: [], all: [], moving: [] };
  for (const el of document.body.querySelectorAll('*')) {
    const cs = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    const hasContent = el.innerText?.trim() || el.matches('img,video,picture') || el.querySelector('img,video');
    if (parseFloat(cs.opacity) < 0.05 && r.width && r.height && hasContent) out.hidden.push(name(el));
    const durs = cs.transitionDuration.split(',').map(ms);
    cs.transitionProperty.split(',').map((p) => p.trim()).forEach((p, i) => {
      const d = durs[i % durs.length];
      if (!(d > 10)) return;
      if (p === 'all') out.all.push(name(el));
      if (layout.test(p)) out.layout.push(`${name(el)} (transition: ${p})`);
      if (moves.test(p)) out.moving.push(name(el));
    });
  }
  for (const a of document.getAnimations()) {
    if (!a.effect?.target || a instanceof CSSTransition) continue;
    const label = `${name(a.effect.target)} (${a.animationName || 'WAAPI'})`;
    const props = new Set(a.effect.getKeyframes().flatMap((k) => Object.keys(k)).map(kebab));
    if (a.effect.getTiming().iterations === Infinity) out.infinite.push(label);
    if ([...props].some((p) => layout.test(p))) out.layout.push(label);
    if ([...props].some((p) => moves.test(p))) out.moving.push(label);
  }
  out.smooth = getComputedStyle(document.documentElement).scrollBehavior === 'smooth';
  out.overflow = document.documentElement.scrollWidth - innerWidth;
  for (const k of ['hidden', 'infinite', 'layout', 'all', 'moving']) out[k] = [...new Set(out[k])];
  return out;
}

(async () => {
  const browser = await chromium.launch();
  const failed = new Set();
  const errors = new Set();
  if (shots) fs.mkdirSync(shots, { recursive: true });

  async function visit(label, opts) {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, ...opts });
    const page = await ctx.newPage();
    const pending = new Set();
    page.on('request', (r) => pending.add(r));
    page.on('requestfinished', (r) => pending.delete(r));
    page.on('requestfailed', (r) => {
      pending.delete(r); if (!/ERR_ABORTED/.test(r.failure()?.errorText || '')) failed.add(r.url());
    });
    page.on('response', (r) => { if (r.status() >= 400) failed.add(r.url()); });
    page.on('pageerror', (e) => errors.add(e.message));
    await page.goto(url, { waitUntil: 'commit', timeout: 15000 });
    // Un CDN que no responde no debe colgar la auditoría: se sigue y se avisa.
    await page.waitForLoadState('load', { timeout: 12000 }).catch(() => {
      pending.forEach((r) => failed.add(r.url() + ' (sin respuesta)'));
    });
    await page.waitForTimeout(400);
    const start = await page.evaluate(inspect);
    // Recorre la página para disparar los reveals.
    const height = await page.evaluate(() => document.documentElement.scrollHeight);
    const step = Math.round(page.viewportSize().height * 0.6);
    for (let y = 0; y <= height + step; y += step) {
      await page.evaluate((top) => window.scrollTo({ top, behavior: 'instant' }), y);
      await page.waitForTimeout(120);
    }
    await page.waitForTimeout(1200);
    const end = await page.evaluate(inspect);
    if (shots) {
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
      await page.screenshot({ path: path.join(shots, label + '.png'), fullPage: true });
    }
    await ctx.close();
    return { start, end };
  }

  const [normal, mobile, noJs, calm] = await Promise.all([
    visit('escritorio', {}),
    visit('movil', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }),
    visit('sin-js', { javaScriptEnabled: false }),
    visit('movimiento-reducido', { reducedMotion: 'reduce' }),
  ]);
  await browser.close();

  let bad = 0;
  const report = (level, title, items) => {
    if (!items.length) return;
    if (level === 'ERROR') bad++;
    console.log(`\n${level}: ${title} (${items.length})`);
    items.slice(0, 8).forEach((i) => console.log('  - ' + i));
    if (items.length > 8) console.log(`  … y ${items.length - 8} más`);
  };
  const union = (k, ...runs) => [...new Set(runs.flatMap((r) => [...r.start[k], ...r.end[k]]))];

  console.log('Auditoría de movimiento: ' + url);
  report('ERROR', 'invisible sin JavaScript, visible con él', noJs.end.hidden.filter((h) => !normal.end.hidden.includes(h)));
  report('ERROR', 'bucle infinito con movimiento reducido', union('infinite', calm));
  if (calm.start.smooth) report('ERROR', 'scroll suave con movimiento reducido', ['html { scroll-behavior: smooth }']);
  report('ERROR', 'errores de JavaScript', [...errors]);
  report('AVISO', 'desplazamiento o escala aún activos con movimiento reducido', union('moving', calm));
  report('AVISO', 'animación en bucle infinito', union('infinite', normal, mobile));
  report('AVISO', 'anima propiedades de layout', union('layout', normal, mobile));
  report('AVISO', 'usa transition: all', union('all', normal, mobile));
  report('AVISO', 'sigue invisible tras recorrer la página (¿menú o modal, o un reveal que no saltó?)',
    [...new Set([...normal.end.hidden, ...mobile.end.hidden])]);
  if (mobile.end.overflow > 1) report('AVISO', 'desborde horizontal en móvil', [`${mobile.end.overflow}px`]);
  report('RECURSOS NO CARGADOS', 'el resultado puede no reflejar la página real', [...failed]);
  if (shots) console.log('\nCapturas en ' + path.resolve(shots));
  console.log(bad ? `\nResultado: ${bad} tipo(s) de error.` : '\nResultado: sin errores.');
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error('No se pudo auditar: ' + e.message); process.exit(2); });
