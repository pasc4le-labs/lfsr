// Render one PNG per clock step of the LFSR into ./frames — feed them to ffmpeg.
//   npm i -D playwright && npx playwright install chromium
//   node render-frames.mjs
//   ffmpeg -framerate 15 -i frames/f%03d.png -c:v libx264 -crf 18 \
//          -pix_fmt yuv420p -movflags +faststart media/lfsr.mp4
//
// The renderer is index.html itself, so the video cannot drift from the page.
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';

const TAPS  = [4, 5, 6, 8];   // 0x1D read with cell 1 = MSB (mask bits {4,3,2,0})
const N     = 8;
const STEPS = 256;            // 255 states + the duplicated closing frame
const START = '10101010';     // 0xAA
const FPS_W = 700;            // svg width in CSS px
const OUT   = 'frames';
const PAGE  = new URL('./index.html', import.meta.url).href;

const states = [];
let bits = START;
for (let k = 0; k < STEPS; k++) {
  const f = TAPS.reduce((a, t) => a ^ Number(bits[t - 1]), 0);
  states.push({ bits, hex: '0x' + parseInt(bits, 2).toString(16).toUpperCase().padStart(2, '0') });
  bits = String(f) + bits.slice(0, N - 1);
}

mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: FPS_W + 20, height: 700 }, deviceScaleFactor: 2 });
await page.goto(PAGE);
await page.fill('#taps', TAPS.join(','));
await page.addStyleTag({ content: `body{width:${FPS_W}px;overflow:hidden}
  #stage svg{width:${FPS_W}px;height:auto}.note{white-space:nowrap;font-size:11.5px}` });
await page.evaluate(() => {
  document.querySelector('.bar').style.display = 'none';   // keep the inputs alive, just hide them
  const d = document.createElement('div');
  d.id = 'tick';
  d.style.cssText = 'font:13px ui-monospace,Menlo,monospace;color:#777;margin:4px 0 6px';
  document.body.prepend(d);
});

const frame = (k) => page.evaluate(([bits, label]) => {
  const el = document.getElementById('bits');
  el.value = bits;
  el.dispatchEvent(new Event('input', { bubbles: true }));
  document.getElementById('tick').textContent = label;
}, [states[k].bits, `step ${String(k).padStart(3, '0')} / 255   state ${states[k].hex}   t = ${k}`]);

await frame(0);
await page.waitForTimeout(150);
const H = Math.ceil(await page.evaluate(() => document.body.getBoundingClientRect().height)) + 6;

for (let k = 0; k < STEPS; k++) {
  if (k) await frame(k);
  await page.screenshot({
    path: `${OUT}/f${String(k).padStart(3, '0')}.png`,
    clip: { x: 0, y: 0, width: FPS_W, height: H },
  });
}
console.log(`${STEPS} frames, ${FPS_W}x${H} css px at 2x dpr -> ${OUT}/`);
await browser.close();
