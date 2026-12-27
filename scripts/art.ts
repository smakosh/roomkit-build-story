// Draws the pictures of the slides with Roomkit's own engine.
//   ROOMKIT=../roomkit sh scripts/art.sh
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { join } from "node:path"

const KIT = process.cwd()
const OUT = process.env.OUT ?? "img"
const load = (path: string) => import(join(KIT, path))

const { PRODUCTS, registerProducts } = await load("lib/catalog.ts")
registerProducts(JSON.parse(readFileSync("data/ikea/catalog.json", "utf8")))
const { buildModel } = await load("lib/model/index.ts")
const { draw } = await load("lib/model/draw.ts")
const { iso } = await load("lib/scene/view.ts")

const only = process.argv.slice(2)
const wants = (name: string) => !only.length || only.includes(name)
const f = (n: number) => String(Math.round(n * 10) / 10)
const save = (name: string, svg: string) => {
  mkdirSync(join(OUT, name, ".."), { recursive: true })
  writeFileSync(join(OUT, name), svg)
  console.log(name, `${Math.round(svg.length / 1024)} KB`)
}

// ---- line drawings, the way the paper manual does them

type V3 = [number, number, number]
type Paint = "white" | "new" | "dark"
const INK = "#111"
const NEW = "#ffdb00"

function lines(model: any, paint: (part: any) => Paint = () => "white", turn = "z") {
  const mats = {
    white: { c: "#ffffff", k: "paint" },
    new: { c: "#ffdb00", k: "paint" },
    dark: { c: "#222222", k: "paint" },
    whiteLeaf: { c: "#ff00ff", k: "paint" },
    newLeaf: { c: "#00ffff", k: "paint" },
  }
  const green = (p: any) => p.geo.t === "foliage" || p.geo.t === "leaves"
  const parts = model.parts.map((p: any) => ({ ...p, mat: green(p) ? `${paint(p)}Leaf` : paint(p) }))
  const d = draw({ ...model, parts, mats, main: "white" }, turn, { flat: true })
  const body = d.body
    .replace(/fill="#([0-9a-f]{6})" stroke="#[0-9a-f]{6}"/g, (_: string, hex: string) => {
      const [r, g, b] = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16))
      if (r && b && !g) return `fill="#fff" stroke="${INK}" stroke-width=".7"`
      if (g && b && !r) return `fill="${NEW}" stroke="${INK}" stroke-width=".7"`
      if (r - b > 40) {
        const k = r / 255
        const c = k > 0.93 ? NEW : k > 0.8 ? "#f7d300" : "#efcb00"
        return `fill="${c}" stroke="${c}"`
      }
      const c = r < 90 ? "#222" : r > 236 ? "#fff" : r > 200 ? "#fafaf8" : "#f1f1ee"
      return `fill="${c}" stroke="${c}"`
    })
    .replace(/stroke="#000" stroke-opacity="[\d.]+"/g, `stroke="${INK}" data-ink=""`)
    .replace(/stroke="#fff" stroke-opacity="[\d.]+"/g, 'stroke="#777"')
  return { ...d, body }
}

const find = (name: string, type: RegExp = /./) => {
  const hit = [...PRODUCTS.values()].filter((p: any) => p.name === name && type.test(p.type ?? ""))
  if (!hit.length) throw new Error(`no ${name} ${type}`)
  return hit.sort((a: any, b: any) => (b.rating?.count ?? 0) - (a.rating?.count ?? 0))[0] as any
}

interface Thing {
  body: string
  at: V3
  size: V3
}

function thing(product: any, at: V3, paint: Paint | ((p: any) => Paint) = "white", turn = "z", dims = product.dims): Thing {
  const model = buildModel(product.spec, dims, { interior: false })
  const d = lines(model, typeof paint === "function" ? paint : () => paint, turn)
  const swap = turn === "x" || turn === "nx"
  return { body: d.body, at, size: swap ? [dims.d, dims.h, dims.w] : [dims.w, dims.h, dims.d] }
}

const poly = (list: V3[], fill: string, extra = "") =>
  `<polygon points="${list.map(([x, y, z]) => iso(x, y, z).map(f).join(",")).join(" ")}" fill="${fill}" stroke="${INK}" stroke-linejoin="round" ${extra}/>`

function room(w: number, d: number, h: number, o: { fill?: string; y?: number; door?: boolean; window?: boolean } = {}) {
  const y = o.y ?? 0
  const t = 9
  const fill = o.fill ?? "#fff"
  const out = [
    poly([[0, y, 0], [w, y, 0], [w, y, d], [0, y, d]], fill),
    poly([[w, y, 0], [w, y - t, 0], [w, y - t, d], [w, y, d]], fill === "#fff" ? "#f1f1ee" : "#efcb00"),
    poly([[0, y, d], [w, y, d], [w, y - t, d], [0, y - t, d]], fill === "#fff" ? "#fafaf8" : "#f7d300"),
    poly([[0, y, 0], [0, y + h, 0], [0, y + h, d], [0, y, d]], fill === "#fff" ? "#fafaf8" : "#f7d300"),
    poly([[0, y, 0], [w, y, 0], [w, y + h, 0], [0, y + h, 0]], fill),
    poly([[0, y + h, 0], [w, y + h, 0], [w, y + h, -t], [-t, y + h, -t], [-t, y + h, d], [0, y + h, d]], "#fff"),
  ]
  if (o.window) {
    const [a, b, lo, hi] = [w * 0.3, w * 0.72, y + 95, y + h - 45]
    out.push(poly([[a, lo, 0], [b, lo, 0], [b, hi, 0], [a, hi, 0]], "#fff"))
    const m = (a + b) / 2
    out.push(poly([[m, lo, 0], [m, hi, 0]], "none"))
  }
  if (o.door) {
    const [a, b, hi] = [d * 0.3, d * 0.3 + 88, y + 205]
    out.push(poly([[0, y, a], [0, hi, a], [0, hi, b], [0, y, b]], "#fff"))
  }
  return out.join("")
}

const put = (list: Thing[], y = 0) =>
  [...list]
    .sort((a, b) => a.at[0] + a.size[0] / 2 + a.at[2] + a.size[2] / 2 + a.at[1] * 0.4 - (b.at[0] + b.size[0] / 2 + b.at[2] + b.size[2] / 2 + b.at[1] * 0.4))
    .map((t) => {
      const [x, v] = iso(t.at[0], t.at[1] + y, t.at[2])
      return `<g transform="translate(${f(x)} ${f(v)})">${t.body}</g>`
    })
    .join("")

function sheet(body: string, box: [number, number, number, number], stroke = 1.5) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box.map(f).join(" ")}" stroke-width="${stroke}" stroke-linejoin="round" stroke-linecap="round">${body.replaceAll("<path ", '<path vector-effect="non-scaling-stroke" ').replaceAll("<polygon ", '<polygon vector-effect="non-scaling-stroke" ')}</svg>`
}

export { buildModel, copyFileSync, draw, f, find, iso, lines, OUT, poly, PRODUCTS, put, room, save, sheet, thing, wants }
