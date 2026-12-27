import { join } from "node:path"

import { buildModel, f, iso, lines, poly, PRODUCTS, room, save, sheet } from "./art"

const KIT = process.cwd()
const load = (path: string) => import(join(KIT, path))
const { compose, inspect } = await load("lib/layout/index.ts")
const { depthSort } = await load("lib/scene/view.ts")

const GROUPS: [string, string, string[]][] = [
  ["Sit", "#ffdb00", ["sofa", "armchair", "coffee-table", "rug", "media", "tv", "lamp-floor", "side-table"]],
  ["Sleep", "#dcdcd6", ["bed", "nightstand", "lamp-table"]],
  ["Eat", "#9cc6ea", ["dining-table", "dining-chair", "chair"]],
  ["Work", "#dcdcd6", ["desk", "desk-chair"]],
]
const ids = (process.env.IDS ?? "s09010617,40104294,90586638,s09574367,60447677,s19324995,80349671,90289172,80213074,10607668").split(",").map((id) => ({ productId: id.startsWith("fx") ? id : `ikea-${id}` }))
const [w, d] = (process.env.SIZE ?? "720x480").split("x").map(Number)
const c = compose("studio", ids, { w, d })
const report = inspect(c)
const TURN = ["z", "x", "nz", "nx"]
const { spec } = c
const zones = GROUPS.map(([name, color, cats]) => {
  const own = c.placed.filter((p: any) => cats.includes(PRODUCTS.get(p.productId)?.category as string) && p.mount !== "wall" && p.mount !== "ceiling")
  if (own.length < 2) return null
  const m = 9
  const [x0, x1] = [Math.max(0, Math.min(...own.map((p: any) => p.x)) - m), Math.min(spec.w, Math.max(...own.map((p: any) => p.x + p.w)) + m)]
  const [z0, z1] = [Math.max(0, Math.min(...own.map((p: any) => p.z)) - m), Math.min(spec.d, Math.max(...own.map((p: any) => p.z + p.d)) + m)]
  return { name, n: own.length, at: iso(x0, 0, z1), front: iso(x1, 0, z1), svg: poly([[x0, 0.4, z0], [x1, 0.4, z0], [x1, 0.4, z1], [x0, 0.4, z1]], color) }
}).filter(Boolean) as any[]
const items = depthSort(c.placed.filter((p: any) => p.mount !== "wall" && p.mount !== "ceiling" && p.mount !== "curtain"))
const body = items
  .map((p: any) => {
    const product = PRODUCTS.get(p.productId) as any
    const size = p.turn % 2 ? { w: p.d, d: p.w, h: p.h } : { w: p.w, d: p.d, h: p.h }
    const [x, y] = iso(p.x, p.y, p.z)
    return `<g transform="translate(${f(x)} ${f(y)})">${lines(buildModel(product.spec, size, { interior: false }), () => "white", TURN[p.turn]).body}</g>`
  })
  .join("")
console.log(c.placed.map((p: any) => `${PRODUCTS.get(p.productId)?.name} ${PRODUCTS.get(p.productId)?.category} t${p.turn} ${Math.round(p.x)},${Math.round(p.z)}`).join(" | "))
console.log("missing", c.missing.length, JSON.stringify({ clashes: report.clashes?.length ?? report.clashes, outside: report.outside }), zones.map((z) => `${z.name} ${z.n} ${z.at.map(f)} ${z.front.map(f)}`).join(" | "))
const x0 = iso(0, 0, spec.d)[0], x1 = iso(spec.w, 0, 0)[0], y1 = iso(spec.w, 0, spec.d)[1], y0 = iso(0, 150, 0)[1]
save("groups.svg", sheet(room(spec.w, spec.d, 150) + zones.map((z) => z.svg).join("") + body, [x0 - 6, y0 - 8, x1 - x0 + 12, y1 - y0 + 16]))
