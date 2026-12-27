import { mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { createRequire } from "node:module"
import { join } from "node:path"

import { buildModel, draw, f, iso, lines, OUT, PRODUCTS, save, sheet } from "./art"

// One KALLAX on its way from listing to furniture.
const ID = "50574883"
const KIT = process.cwd()
const sharp = createRequire(join(KIT, "package.json"))("sharp")
mkdirSync(join(OUT, "line"), { recursive: true })
await sharp(`.cache/ikea/img/${ID}.jpg`).trim({ threshold: 12 }).resize({ width: 520 }).webp({ quality: 84 }).toFile(join(OUT, "line/photo.webp"))

const p = PRODUCTS.get(`ikea-${ID}`) as any
const { w, d, h } = p.dims
const model = buildModel(p.spec, p.dims, { interior: false })

{
  const drawing = lines(model)
  const [x, y, vw, vh] = drawing.viewBox
  const o = 9
  const seg = (a: number[], b: number[]) => `<path d="M${a.map(f)}L${b.map(f)}" stroke="#0058a3" fill="none" stroke-width="1.6"/>`
  const dot = (a: number[]) => `<circle cx="${f(a[0])}" cy="${f(a[1])}" r="1.1" fill="#0058a3" stroke="none"/>`
  const text = (a: number[], s: string, anchor: string) =>
    `<text font-family=\"'Noto Sans',Arial,Helvetica,sans-serif\" x="${f(a[0])}" y="${f(a[1])}" text-anchor="${anchor}" font-size="9" font-weight="800" fill="#0058a3" stroke="none">${s}</text>`
  const [w0, w1] = [iso(0, 0, d + o), iso(w, 0, d + o)]
  const [d0, d1] = [iso(w + o, 0, d), iso(w + o, 0, 0)]
  const [h0, h1] = [iso(-o * 0.8, 0, d + o * 0.6), iso(-o * 0.8, h, d + o * 0.6)]
  const mid = (a: number[], b: number[]) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
  const cm = (n: number) => `${Math.round(n)} cm`
  const [mw, md, mh] = [mid(w0, w1), mid(d0, d1), mid(h0, h1)]
  save(
    "line/size.svg",
    sheet(
      drawing.body + seg(w0, w1) + seg(d0, d1) + seg(h0, h1) + [w0, w1, d0, d1, h0, h1].map(dot).join("") + text([mw[0] - 5, mw[1] + 11], cm(w), "middle") + text([md[0] + 4, md[1] + 9], cm(d), "start") + text([mh[0] - 4, mh[1] + 3], cm(h), "end"),
      [x - 40, y - 3, vw + 68, vh + 17]
    )
  )
}
{
  const plan = JSON.parse(readFileSync(`public/manuals/${ID}.json`, "utf8"))
  const at = Math.max(3, Math.floor(plan.steps.length * 0.6))
  const done = new Set<string>(plan.steps.slice(0, at).flatMap((s: any) => s.parts))
  let next = at
  while (!plan.steps[next].parts.length) next++
  const fresh = new Set<string>(plan.steps[next].parts)
  const lift: Record<string, number[]> = { top: [0, 26, 0], bottom: [0, -26, 0], left: [-30, 0, 0], right: [30, 0, 0], front: [0, 0, 40], back: [0, 0, -40] }
  const by = lift[plan.steps[next].from]
  const shown = model.parts.filter((q: any) => done.has(q.id) || fresh.has(q.id)).map((q: any) => (fresh.has(q.id) ? { ...q, at: q.at.map((v: number, i: number) => v + by[i]) } : q))
  console.log("step", plan.steps[next].no, plan.steps[next].title, [...fresh], plan.steps[next].hw)
  const s = lines({ ...model, parts: shown }, (q) => (fresh.has(q.id) ? "new" : "white"))
  const [x, y, vw, vh] = s.viewBox
  save("line/step.svg", sheet(s.body, [x - 3, y - 3, vw + 6, vh + 6]))
}
{
  const s = draw(model, "z", { flat: true })
  const [x, y, vw, vh] = s.viewBox
  writeFileSync(join(OUT, "line/now.svg"), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${vw} ${vh}" stroke-width=".7" stroke-linejoin="round">${s.body.replaceAll("<path ", '<path vector-effect="non-scaling-stroke" ')}</svg>`)
}
