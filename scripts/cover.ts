import { join } from "node:path"

import { f, iso, save } from "./art"

const KIT = process.cwd()
const load = (path: string) => import(join(KIT, path))
const { composeDesign } = await load("lib/home.ts")
const { demoFlat } = await load("lib/server/demo.ts")
const { cord, pieceSvg, sceneOf, shadow } = await load("lib/scene/index.ts")

const room = demoFlat()[0]
const { composition } = composeDesign(room)
const scene = sceneOf(composition, { palette: room.design.palette, uid: "cv", quarter: 0, finish: room.finish })
void cord

const LIFT: Record<string, number> = { sofa: 74, media: 52, tv: 104, plant: 96, "coffee-table": 58, ottoman: 34, "lamp-floor": 66, rug: 16 }
let n = 0
const parts = [...scene.rugs, ...scene.items].map((piece: any) => {
  const p = piece.placed
  const wall = p.mount === "wall" || p.mount === "curtain" || p.y > 60
  const up = LIFT[piece.product.category] ?? (wall ? 24 : 48)
  const side = wall ? (p.turn % 2 ? -14 : 14) : 0
  const i = n++
  const feet =
    p.mount === "floor" || p.mount === "rug"
      ? [[p.x, p.z], [p.x + p.w, p.z], [p.x, p.z + p.d], [p.x + p.w, p.z + p.d]]
          .map(([x, z]) => {
            const [a, b] = iso(x, 0, z)
            return `M${f(a)} ${f(b)}V${f(b - up)}`
          })
          .join("")
      : ""
  return {
    rug: p.mount === "rug",
    floor: p.mount === "floor",
    shade: p.mount === "floor" ? shadow(p, "cv") : "",
    guide: feet ? `<path class="guide" d="${feet}"/>` : "",
    body: `<g class="part" style="--x:${side}px;--y:${-up}px;--i:${i}">${p.mount === "surface" ? shadow(p, "cv") : ""}${pieceSvg(piece, "cv", false)}</g>`,
    name: `${piece.product.name} ${piece.product.category}`,
  }
})
console.log(parts.map((p) => p.name).join(", "))

const { x, y, w, h } = scene.frame
save(
  "cover.svg",
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${[x - 8, y - 40, w + 16, h + 44].map(f).join(" ")}" role="img" aria-label="A living room with its furniture hanging in the air, waiting to be put down"><defs>${scene.shell.defs}${[...scene.symbols.values()].join("")}</defs>${scene.shell.back}${parts
    .filter((p) => p.rug)
    .map((p) => p.guide + p.body)
    .join("")}${scene.shell.front}${parts.map((p) => p.shade).join("")}${parts
    .filter((p) => !p.rug)
    .map((p) => p.guide + p.body)
    .join("")}</svg>`
)
