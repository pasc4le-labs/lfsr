# lfsr

A parametric figure generator for a **Fibonacci LFSR** (linear-feedback shift register),
plus the tooling that turned it into an animation.

Input a register state and a tap mask, get the schematic: cells, bit markers, hatched
taps, the XOR chain and the feedback loop. `next state` clocks the register one step,
`download SVG` gives you the vector file.

**Live:** <https://lfsr.vercel.app>

![8-bit LFSR, state 0xAA](media/poster.png)

## Conventions

- Cell 1 is the **leftmost** cell and receives the feedback; cell *N* is the output.
- Cell *i* holds bit `N-i` of the state word, i.e. **cell 1 is the MSB**.
- `next = feedback + state[:-1]` — the register shifts toward the output.
- `feedback = XOR` of the tapped bits, `f = ⊕ b_t`.

The state takes binary or hex, and the width comes from what you type: `0xAA` is 8
cells, `0x00AA` is 16 (leading zeros count), `10101010` is 8. Bare hex works when it
has letters (`AA`); a bare run of `0`/`1` is always binary, so write `0x10` for hex 10.

Taps accept three forms, 1-based over cells: `6,10,12,16` positions,
`0000010001010001` a mask the width of the register, or `0x1D` the same mask in hex —
where bit 0 sits at the output end, so `0x1D` on 8 cells is `b4 ⊕ b5 ⊕ b6 ⊕ b8`.

`next state` writes back in whichever notation the field is already in, and the
read-out shows the next state in binary and hex.

## The animation

[`media/lfsr_8bit_0xAA_taps0x1D_256steps.mp4`](media/lfsr_8bit_0xAA_taps0x1D_256steps.mp4)
— 8 bits, state `0xAA`, mask `0x1D`, 256 clock steps, 1400x726, **4.95 fps**
(0.33x real-time, 51.7 s).

`0x1D = 0b0001_1101` read with bit 0 at the output end puts the taps on **cells 4, 5, 6, 8**:

```
f = b4 ⊕ b5 ⊕ b6 ⊕ b8          x⁸ + x⁴ + x³ + x² + 1
```

That polynomial is primitive, so the register walks a **255-state cycle** and returns to
`0xAA` at step 255 — the 256th frame is the closing duplicate. Drop it for a seamless loop.

First states: `AA D5 EA F5 FA 7D 3E 9F …`

## Files

| file | what |
|---|---|
| `index.html` | the generator — one file, no build step, no dependencies |
| `render-frames.mjs` | drives that page in headless chromium, one PNG per clock |
| `media/*.mp4` | the rendered animation |

## Regenerate

```bash
npm i -D playwright && npx playwright install chromium
node render-frames.mjs
ffmpeg -framerate 99/20 -i frames/f%03d.png -r 99/20 -c:v libx264 -crf 18 \
       -pix_fmt yuv420p -movflags +faststart media/lfsr.mp4   # 4.95 fps = 0.33x
```

The video is rendered *by the page itself*, so it cannot drift from the figure.

## Deploy

```bash
npx vercel deploy --prod      # index.html is the whole site
```

## Credits

Gate symbol: [XOR_ANSI.svg](https://commons.wikimedia.org/wiki/File:XOR_ANSI.svg) by
jjbeard, public domain — embedded unmodified except for a mirror, since this figure
runs its gates right-to-left with the output on the left.

## License

MIT
