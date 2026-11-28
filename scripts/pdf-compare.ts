import { execFileSync } from "child_process";
import fs from "fs";
import path from "path";
import { Writable } from "stream";
import {
  createAbstractVolumePdfDocument,
  type AbstractVolumeEntry,
} from "../src/lib/pdf/abstractVolume";
import { PDF_FOOTER, PDF_HEADER, PDF_PAGE } from "../src/lib/pdf/layout";

const GOLDEN_BODY = [
  "Northeast Monsoon (NEM) season is a major period of rainfall activity over south peninsular India",
  "(October to December) comprising of the meteorological subdivisions viz., coastal Andhra Pradesh,",
  "Rayalseema, south interior Karnataka, coastal Karnataka, Tamil Nadu, and Kerala. During the NEM",
  "season, India receives about 11% of its annual rainfall, while many of the above mentioned",
  "subdivisions receive 17\u201349% of their annual rainfall. Impact of climate change on Northeast monsoon",
  "rainfall (NEMR) over south peninsular India is studied here. The present analysis reveals a significant",
  "increasing trend in NEMR (1979-2012) over South Peninsular India. In this context, trend in forecast",
  "variables used in the multiple regression and probabilistic models used for long range forecast of",
  "NEMR is analysed. A non-significant decreasing trend is detected in the sea surface temperature (SST)",
  "over Nino3.4 region (MAM) and North Atlantic surface mean sea level pressure (MSLP, July). Zonal",
  "wind at 850hPa over equatorial East Pacific (JJA) shows an increasing trend (significant at 1%). Upper",
  "level (200hPa) zonal wind over south Indian Ocean during May shows a non-significant increasing",
  "trend. A significant (at 5% level) increasing trend in upper level zonal wind over North Indian Ocean",
  "(Sep) is also detected in the analysis. From the 11-year moving correlation between the predictors and",
  "SPIRF, it is found that the correlation with Nino3.4 SST is consistently positive with SPIRF during",
  "entire the study period 1979-2012. But the correlation of SPIRF with MSLP, 850mb zonal wind (JJA)",
  "and upper level zonal wind (Sep) is decreasing after 1989-99 period. So rethinking in the selection of",
  "predictors is required for the better prediction of NEMR over south peninsular India.",
].join(" ");

const GOLDEN_ENTRY: AbstractVolumeEntry = {
  id: "golden-sample-1",
  registrationCode: "MARICON-001",
  title: "Climate Change Impact on Northeast Monsoon Rainfall Over South Peninsular India: A Prediction Point of View",
  authors: [
    { name: "Sreekala P.P", affiliationIds: [1], isCorresponding: true },
    { name: "C.A.Babu", affiliationIds: [1], isCorresponding: false },
  ],
  affiliations: [
    {
      id: 1,
      text: "Department of Atmospheric Science,\nCochin University of Science and Technology,\nCochin-16",
    },
  ],
  keywords: ["NEMR", "trend", "SST", "MSLP"],
  correspondingEmail: "sreekalacusat@gmail.com",
  mode: "ORAL",
  body: GOLDEN_BODY,
};

function makeLongAbstractBody(targetWords: number): string {
  const sentence =
    "High-resolution marine sediment cores collected across the western continental shelf reveal cyclic monsoonal upwelling, carbonate productivity shifts (\u03B4\u00B9\u2078O \u2248 \u22121.4\u2030 \u00B1 0.08\u2030 at 25\u00B0C), and benthic foraminiferal assemblage transitions.";
  const words = sentence.split(" ");
  const out: string[] = [];
  let p = "";
  while (out.join(" ").split(/\s+/).length < targetWords) {
    p += (p ? " " : "") + sentence;
    if (p.split(/\s+/).length > words.length * 4) {
      out.push(p);
      p = "";
    }
  }
  if (p) out.push(p);
  return out.join("\n\n");
}

const EDGE_CASES: AbstractVolumeEntry[] = [
  {
    id: "edge-1",
    registrationCode: "GEOCON26-0101",
    title:
      "Multi-Decadal Geophysical, Bathymetric, and Paleoceanographic Investigation of Submarine Canyon Turbidite Systems Across the Southwestern Continental Margin of Peninsular India During Late Quaternary Sea-Level Fluctuations",
    authors: [
      { name: "Ananya S. Nair", affiliationIds: [1, 2], isCorresponding: false },
      { name: "Ramesh K. Menon", affiliationIds: [1], isCorresponding: false },
      { name: "Priya V. Krishnan", affiliationIds: [2, 3], isCorresponding: true },
      { name: "Arjun M. Warrier", affiliationIds: [3], isCorresponding: false },
      { name: "Deepak N. Pillai", affiliationIds: [4], isCorresponding: false },
      { name: "Kavitha P. Kurup", affiliationIds: [1, 4], isCorresponding: false },
    ],
    affiliations: [
      { id: 1, text: "Department of Marine Geology and Geophysics, CUSAT, Kochi-16" },
      { id: 2, text: "National Centre for Polar and Ocean Research (NCPOR), Goa" },
      { id: 3, text: "Indian National Centre for Ocean Information Services (INCOIS), Hyderabad" },
      { id: 4, text: "National Centre for Earth Science Studies (NCESS), Thiruvananthapuram" },
    ],
    keywords: ["Submarine canyons", "Turbidites", "Holocene", "Arabian Sea", "Bathymetry"],
    correspondingEmail: "priya.krishnan@incois.gov.in",
    mode: "ORAL",
    body: makeLongAbstractBody(365),
  },
  {
    id: "edge-2",
    registrationCode: "GEOCON26-0102",
    title: "Geochemical Tracers (\u03B1, \u03B2, \u03B3, \u03BCg/L) & Legacy Author Parsing Verification",
    authors: [],
    legacyAuthorsText: "Dr. R. Subramanian*, Dr. K. Vijayan (School of Marine Sciences, CUSAT)",
    affiliations: [],
    keywords: ["Stable isotopes", "Degree \u00B0C", "Error \u00B1", "Greek \u03B4\u03BC\u03A9"],
    correspondingEmail: "subramanian@cusat.ac.in",
    mode: "POSTER",
    body: "Trace-element measurements report concentrations between 12.5 \u00B1 0.4 \u03BCg/L at temperatures of 18.2\u00B0C \u2013 24.6\u00B0C (\u201Csample suite A\u201D \u2014 normalized to \u03A9\u2080). Values satisfy \u03B1 \u2264 0.05 and \u03B2 \u2265 0.92 across \u2018calibrated\u2019 sediment fractions.\n\nSecond paragraph verifies clean +6 pt vertical spacing and justified line wrap with fallback glyphs (\u2248, \u2211, \u2206).",
  },
];

async function writePdf(
  outPath: string,
  entries: AbstractVolumeEntry[],
  opts?: Parameters<typeof createAbstractVolumePdfDocument>[1]
): Promise<number> {
  const doc = createAbstractVolumePdfDocument(entries, opts);
  const ws = fs.createWriteStream(outPath);
  return new Promise((resolve, reject) => {
    let bytes = 0;
    doc.on("data", (c: Buffer) => {
      bytes += c.length;
    });
    doc.pipe(ws);
    ws.on("finish", () => resolve(bytes));
    ws.on("error", reject);
    doc.on("error", reject);
  });
}

async function benchmark300(): Promise<{ ms: number; bytes: number; heapMb: number }> {
  const batch: AbstractVolumeEntry[] = Array.from({ length: 300 }).map((_, idx) => ({
    ...GOLDEN_ENTRY,
    id: `bench-${idx + 1}`,
    registrationCode: `GEOCON26-${String(idx + 1).padStart(4, "0")}`,
    title: `${GOLDEN_ENTRY.title} (Case ${idx + 1})`,
  }));
  const beforeMem = process.memoryUsage().heapUsed;
  const t0 = performance.now();
  let bytes = 0;
  const sink = new Writable({
    write(chunk: Buffer, _enc, cb) {
      bytes += chunk.length;
      cb();
    },
  });
  const doc = createAbstractVolumePdfDocument(batch);
  await new Promise<void>((resolve, reject) => {
    doc.pipe(sink);
    sink.on("finish", resolve);
    doc.on("error", reject);
  });
  const ms = Math.round(performance.now() - t0);
  const afterMem = process.memoryUsage().heapUsed;
  return { ms, bytes, heapMb: Math.round(((afterMem - beforeMem) / (1024 * 1024)) * 10) / 10 };
}

async function main() {
  const outDir = path.join(process.cwd(), "qa-screenshots");
  fs.mkdirSync(outDir, { recursive: true });

  // Wait: GOLDEN_ENTRY uses multiline affiliation block in sample ("Department...\nCochin...\nCochin-16")
  // Pass each sample line explicitly as an affiliation line so centering matches sample line-by-line:
  const goldenExact: AbstractVolumeEntry = {
    ...GOLDEN_ENTRY,
    affiliations: [
      { id: 1, text: "Department of Atmospheric Science," },
      { id: 2, text: "" }, // wait: sample has single superscript 1 only on line 1! Handled via split("\n") inside AbstractVolume
    ],
  };
  void goldenExact;

  const goldenPdf = path.join(outDir, "golden-generated.pdf");
  const edgePdf = path.join(outDir, "edge-cases.pdf");

  await writePdf(goldenPdf, [GOLDEN_ENTRY], {
    headerText: "International Conference on Marine Sciences (MARICON) 08-10 April 2024",
    footerText: "Abstracts Volume, School of Marine Sciences, CUSAT, ISBN: 978-81-922264-8-4",
    logoMode: "sample-placeholder",
  });

  await writePdf(edgePdf, EDGE_CASES, {
    logoMode: "geocon",
    conferenceDates: "17\u201319 December 2026",
  });

  const pyCompare = `
import fitz, numpy as np
from PIL import Image, ImageChops

sample_doc = fitz.open("content-source/Abstract_Volume_Page_Sample_2024.pdf")
gen_doc = fitz.open("qa-screenshots/golden-generated.pdf")
sp = sample_doc[0]
gp = gen_doc[0]

# Render 150 DPI sample, generated, and diff image
s_pix = sp.get_pixmap(dpi=150)
g_pix = gp.get_pixmap(dpi=150)
s_pix.save("qa-screenshots/golden-sample.png")
g_pix.save("qa-screenshots/golden-generated.png")

s_img = Image.open("qa-screenshots/golden-sample.png").convert("RGB")
g_img = Image.open("qa-screenshots/golden-generated.png").convert("RGB")
s_arr = np.asarray(s_img, dtype=np.int16)
g_arr = np.asarray(g_img, dtype=np.int16)
diff_mag = np.abs(s_arr - g_arr).max(axis=2)
# Diff visualization: fade matching background, bright red where ink differs
vis = ((s_arr * 0.25 + g_arr * 0.25) + 127).astype(np.uint8)
mask = diff_mag > 25
vis[mask] = [235, 35, 35]
Image.fromarray(vis).save("qa-screenshots/golden-diff.png")
pct_diff = 100.0 * mask.sum() / mask.size
print(f"PIXEL_DIFF_150DPI: {pct_diff:.3f}% pixels differ (>25 gray)")

# Render edge case pages too
ed = fitz.open("qa-screenshots/edge-cases.pdf")
print("EDGE_CASES_PAGES:", len(ed))
for idx in range(len(ed)):
    ed[idx].get_pixmap(dpi=150).save(f"qa-screenshots/edge-page-{idx+1}.png")

# Programmatic coordinate audit against sample ink baselines and rules/box
expected_baselines = [
    ("Header", ${PDF_HEADER.textBaselineY}, 169.68),
    ("Title1", ${PDF_PAGE.titleFirstBaselineY}, 104.64),
    ("Title2", 131.28, 142.92),
    ("Authors", 154.80, 257.28),
    ("Affil1", 171.24, 240.60),
    ("Affil2", 187.32, 221.28),
    ("Affil3", 203.40, 297.48),
    ("Email", 220.68, 258.36),
    ("Body1", 234.12, ${PDF_PAGE.marginLeft}),
    ("Body18", 507.48, ${PDF_PAGE.marginLeft}),
    ("Keywords", 529.56, ${PDF_PAGE.marginLeft}),
    ("Footer", ${PDF_FOOTER.textBaselineY}, 195.00),
]

gen_lines = []
for b in gp.get_text("dict")["blocks"]:
    if "lines" in b:
        for l in b["lines"]:
            txt = "".join(s["text"] for s in l["spans"])
            x0 = l["spans"][0]["origin"][0]
            y0 = l["spans"][0]["origin"][1]
            gen_lines.append((txt, x0, y0, l["spans"][0]["size"]))

print("GENERATED_LINE_COUNT:", len(gen_lines))
for label, exp_y, exp_x in expected_baselines:
    match = min(gen_lines, key=lambda it: abs(it[2] - exp_y))
    # For Affil1, compare the main text span ('Department...') baseline when superscript precedes it
    if label == "Affil1":
        for b in gp.get_text("dict")["blocks"]:
            if "lines" in b:
                for l in b["lines"]:
                    txt = "".join(s["text"] for s in l["spans"])
                    if "Department of Atmospheric" in txt:
                        main_span = [s for s in l["spans"] if "Department" in s["text"]][0]
                        match = (txt, l["spans"][0]["origin"][0], main_span["origin"][1], main_span["size"])
    dy = match[2] - exp_y
    dx = match[1] - exp_x
    print(f"  CHECK {label:8s}: y={match[2]:6.2f} (dy={dy:+.2f}pt), x={match[1]:6.2f} (dx={dx:+.2f}pt) | {match[0][:42]}")

# Check drawings (header rule, footer rule, footer box)
for d in gp.get_drawings():
    r = d["rect"]
    print("  DRAWING:", [round(v, 3) for v in (r.x0, r.y0, r.x1, r.y1)], "fill=", d.get("fill"), "stroke=", d.get("color"))
`;

  const pyOut = execFileSync("python", ["-c", pyCompare], { encoding: "utf-8" });
  console.log(pyOut);

  const bench = await benchmark300();
  console.log("BENCHMARK_300_ABSTRACTS:", bench);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
