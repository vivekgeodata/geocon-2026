# Abstract Volume PDF Specification (Measured Reference)

Measured directly from [Abstract_Volume_Page_Sample_2024.pdf](./Abstract_Volume_Page_Sample_2024.pdf) using PyMuPDF (`fitz`), PDF `/Contents` stream inspection, and 600 DPI (`0.12 pt/px`) raster ink analysis.

## 1. Page Geometry & Margins (Points)

| Property | Sample Value | Constant (`src/lib/pdf/layout.ts`) |
| --- | --- | --- |
| Page Size | US Letter `612.0 × 792.0 pt` (`8.5" × 11"`) | `PAGE_WIDTH`, `PAGE_HEIGHT` |
| Left Ink Margin (Body / Keywords) | `100.56 pt` (`1.397"`) | `MARGIN_LEFT` |
| Right Margin (Body Ink Right Edge) | `72.00 pt` (`1.00"`, right ink at `540.00 pt`) | `MARGIN_RIGHT` |
| Printable Body Width | `439.56 pt` (`100.56 .. 540.12`) | `CONTENT_WIDTH` |
| Horizontal Center Axis (Title / Authors / Affils / Email) | `320.34 pt` (`(100.56 + 540.12) / 2`) | `CONTENT_CENTER_X` |
| Top Title First Baseline | `113.76 pt` from top | `TITLE_FIRST_BASELINE_Y` |
| Safe Bottom Content Baseline Limit | `718.00 pt` (`24 pt` above footer rule) | `MAX_CONTENT_Y` |

## 2. Colors (Sample Palette — Website Navy NOT Used)

| Element | RGB (0–1) | Hex | Constant |
| --- | --- | --- | --- |
| Header Rule & Footer Rule | `(0.180, 0.459, 0.714)` | `#2E75B6` | `COLOR_RULE` |
| Footer Page Number Box Fill | `(0.184, 0.333, 0.592)` | `#2F5597` | `COLOR_PAGE_BOX` |
| Presenting Author Email Text & Underline | `(0.0, 0.0, 1.0)` | `#0000FF` | `COLOR_LINK_BLUE` |
| Primary Body / Headings / Header / Footer Ink | `(0.0, 0.0, 0.0)` | `#000000` | `COLOR_INK` |
| Page Number Text Inside Box | `(1.0, 1.0, 1.0)` | `#FFFFFF` | `COLOR_WHITE` |

## 3. Vector Rules, Box, Underline & Logo

| Element | Coordinates (top-down pt) | Stroke / Fill |
| --- | --- | --- |
| Header Rule | `(75.00, 77.95)` -> `(539.25, 77.95)` | `0.50 pt` solid `#2E75B6` |
| Sample Header Logo Slot | `x=497.25`, `y=33.00`, `42.75 × 42.75 pt` | `130×130 px` raster in sample |
| GEOCON Header Logo Placement | Right edge `540.00 pt`, `116 × 21.44 pt`, `y = 43.0` (`10 pt` clear of header text) | `geocon-520.png` (`520×96`, `5.41:1`) |
| Email Underline | `0.48 pt` high filled rect / stroke directly under `Email: ...` baseline (`+1.5 pt` offset) | `#0000FF` |
| Footer Rule | `(72.00, 742.00)` -> `(536.25, 742.00)` | `1.00 pt` solid `#2E75B6` |
| Footer Page Number Box | `x=539.25`, `y=741.445`, `w=36.00`, `h=22.50` | Fill `#2F5597` |

## 4. Font Identification, License Analysis & Alternatives

- `pdffonts` / PyMuPDF font table reports `ABCDEE+Calibri` (only for empty whitespace runs); Microsoft Word 2010 exported all visible glyphs as `/SMask` high-resolution glyph strips (`600 DPI`).
- Visual glyph comparison (`S`, `R`, `P`, `k`, italic `g`, `@`, bold strokes) and metric regression against system fonts identify the sample typeface as **Book Antiqua / Palatino** (`BKANT.TTF` / `ANTQUAB.TTF` / `ANTQUAI.TTF`, Microsoft/Monotype proprietary fonts).
- Because Book Antiqua / Palatino are proprietary, they are **not** copied into the repository.
- Open-licensed candidates benchmarked on the exact 18-line sample abstract at `CONTENT_WIDTH = 439.56 pt`:
  1. **Domitian** (`OFL-1.1`, open Palatino revival — `Domitian-Roman/Bold/Italic/BoldItalic.otf`): `0.0–0.1 pt` metric difference vs Book Antiqua (`449.8 vs 449.8` on line 17 at 12 pt; `375.9 vs 375.9` at 10 pt), **18/18 identical body line breaks** at `9.65 pt`, `capH/xH` within `0.1 pt`, full Unicode coverage (Greek `αβγδμπΩ`, `°`, `±`, `–`, `—`, curly quotes, superscripts `⁰¹²³⁴⁵⁶⁷⁸⁹`, zero missing glyphs). **Selected.**
  2. **Caladea** (`Apache-2.0`, Cambria metric clone — `Caladea-*.ttf`): narrower uppercase metrics (`265–302 pt` vs `352 pt` on Title2 at 12 pt); hits 18 lines only at `10.5 pt`, distinct letterforms (transitional/slab vs calligraphic Palatino).
  3. **Gelasio** (`OFL-1.1`): `15/18` line breaks at `9.65 pt`, noticeably taller x-height (`4.9 vs 4.6`) and lacks matching italic `g`/uppercase `R`.
  4. **EB Garamond** (`OFL-1.1`): much narrower (`16` lines at `9.65 pt`), `3/18` line-break match.
- Fallback font bundled: `public/fonts/DejaVuSerif.ttf` for exotic scientific symbols outside Domitian.

## 5. Typography Sizes, Baselines & Line Spacing (Points)

| Block | Style | Font Size | Leading / Baseline Step | Color & Alignment |
| --- | --- | --- | --- | --- |
| Header Line | `Italic` (`Domitian-Italic`) | `10.22 pt` | Baseline `56.52 pt` | `#000000`, right-aligned to `x=488.4` (sample) / `10 pt` clear of GEOCON logo |
| Title (uppercase at render) | `Bold` (`Domitian-Bold`) | `11.65 pt` | First baseline `113.76 pt`; step `17.52 pt` | `#000000`, centered on `320.34 pt` |
| Gap Title -> Authors | — | — | `23.52 pt` (`131.28 -> 154.80`) | — |
| Authors | `Bold` (`Domitian-Bold`) | `11.15 pt` | Baseline `154.80 pt`; sup size `0.63×` (`7.0 pt`), baseline lift `+4.92 pt` | `#000000`, centered on `320.34 pt` |
| Gap Authors -> Affiliations | — | — | `16.44 pt` (`154.80 -> 171.24`) | — |
| Affiliations | `Roman` (`Domitian-Roman`) | `9.85 pt` | Step `16.08 pt`; sup size `0.63×` (`6.2 pt`), baseline lift `+3.80 pt` | `#000000`, centered on `320.34 pt` |
| Gap Affiliations -> Email | — | — | `17.28 pt` (`203.40 -> 220.68`) | — |
| Email (`*Email: ...`) | `Italic` (`Domitian-Italic`) | `9.20 pt` | Baseline `220.68 pt` | `*` in `#000000`, `Email: addr` in `#0000FF` underlined (`0.48 pt` at `+1.5 pt`) |
| Gap Email -> Body | — | — | `13.44 pt` (`220.68 -> 234.12`) | — |
| Body Abstract | `Roman` (`Domitian-Roman`) | `9.65 pt` | Step `16.08 pt`; paragraph gap `+6.00 pt` (`22.08 pt` baseline step) | `#000000`, justified across `439.56 pt` (last line left-aligned) |
| Gap Body -> Keywords | — | — | `+6.00 pt` (`22.08 pt` total baseline step) | — |
| Keywords | `BoldItalic` label + `Italic` list | `9.65 pt` | Step `16.08 pt` | `#000000`, left-aligned at `100.56 pt` |
| Footer Volume Line | `Italic` (`Domitian-Italic`) | `10.33 pt` | Baseline `752.40 pt` | `#000000`, right-aligned to `x=535.92` |
| Page Number | `Roman` (`Domitian-Roman`) | `10.20 pt` | Baseline `756.60 pt` | `#FFFFFF`, centered in box `[539.25..575.25]` |

## 6. OpenType & Justification Notes

- Sample `'fi'` glyph inspection (`significant` at 600 DPI) shows **separate `'f'` and `'i'` glyphs** (non-ligated) matching Word's default behavior, with OpenType kerning (`kern`) active.
- Justification distributes word spaces evenly per wrapped line (`extraSpace / gapCount`), keeping the final line of each paragraph left-aligned at `x = 100.56 pt`.
