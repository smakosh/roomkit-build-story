import { readFileSync } from "node:fs"

import { buildModel, f, find, iso, lines, poly, PRODUCTS, put, room, save, sheet, thing } from "./art"

type V3 = [number, number, number]
const [W, D, H] = [420, 360, 250]

const klippan = find("KLIPPAN", /Loveseat/)
const lack = find("LACK", /Coffee table/)
const lamp = find("NYMÅNE", /Floor lamp/)
const billy = find("BILLY", /^Bookcase$/)
const poang = find("POÄNG", /^Armchair$/)
const kallax = find("KALLAX", /^Shelf unit$/)
const pick = (id: string) => PRODUCTS.get(id) as any
const long = pick("ikea-90574881")

const rug = (paint: string): string => poly([[128, 0.5, 118], [352, 0.5, 118], [352, 0.5, 262], [128, 0.5, 262]], paint)
const first = (paint: "white" | "new") => [
  thing(klippan, [150, 0, 14], paint),
  thing(lack, [178, 0, 150], paint),
  thing(lamp, [356, 0, 22], paint),
]
const guides = (paint: "white" | "new") => [thing(billy, [2, 0, 14], paint, "x")]
const plant = pick("ikea-10287049")
const catalog = (paint: "white" | "new") => [
  thing(poang, [334, 0, 176], paint, "nx"),
  thing(kallax, [2, 0, 232], paint, "x", { w: 76.5, d: 39.1, h: 76.5 }),
  thing(plant, [66, 0, 4], paint),
]
const shell = (o = {}) => room(W, D, H, { window: true, door: true, ...o })
const frame: [number, number, number, number] = [-133, -114, 287, 261]

save("steps/1.svg", sheet(shell() + put(first("new")), frame))
save("steps/2.svg", sheet(shell() + put([...first("white"), ...guides("new")]), frame))
save("steps/3.svg", sheet(shell() + rug("#ffdb00") + put([...first("white"), ...guides("white"), ...catalog("new")]), frame))

// 4: the film
const bench = pick("ikea-90586638")
const tv = PRODUCTS.get("fx-tv") as any
const tvThing = thing(tv, [22, 56.2, 8], "new", "z", { w: 138, d: 22, h: 84 })
const play = (x: number, y: number, z: number, s: number) =>
  poly([[x, y - s, z], [x, y + s, z], [x + s * 1.75, y, z]], "#111")
save(
  "steps/4.svg",
  sheet(put([thing(bench, [0, 0, 0], "white"), tvThing]) + play(74, 102, 31, 17), [-34, -62, 104, 105])
)

// 5: floors
const bed = find("MALM", /^Bed frame$/)
const lift = 320
const posts = [[0, 0], [W, 0], [0, D], [W, D]].map(([x, z]) => {
  const [a, b] = [iso(x, 0, z), iso(x, lift, z)]
  return `<path d="M${a.map(f)}L${b.map(f)}" stroke="#111" fill="none" stroke-dasharray="5 5"/>`
})
save(
  "steps/5.svg",
  sheet(
    room(W, D, 90) +
      rug("#fff") +
      put([thing(klippan, [150, 0, 14]), thing(lack, [178, 0, 150]), thing(poang, [334, 0, 176], "white", "nx")]) +
      posts.join("") +
      room(W, D, 90, { y: lift, fill: "#ffdb00" }) +
      put([thing(bed, [120, 0, 6], "white"), thing(billy, [2, 0, 200], "white", "x", { w: 80, d: 28, h: 84 })], lift),
    [-186, -190, 396, 344]
  )
)

// 6: the build guide, a step of KALLAX taken from its plan
{
  const spec = long.spec
  const dims = long.dims
  const model = buildModel(spec, dims, { interior: false })
  const far = (p: any): V3 => {
    if (/top/.test(p.id)) return [0, 34, 0]
    if (/side|right/.test(p.id) && p.at[0] > 0) return [40, 0, 0]
    return [0, 0, 0]
  }
  const moved = { ...model, parts: model.parts.map((p: any) => ({ ...p, at: p.at.map((v: number, i: number) => v + far(p)[i]) as V3 })) }
  const d = lines(moved, (p) => (far(p).some(Boolean) ? "new" : "white"))
  console.log(model.parts.map((p: any) => `${p.id}@${p.at.map((v: number) => Math.round(v))}`).join(" "))
  const [x, y, w, h] = d.viewBox
  save("steps/6.svg", sheet(d.body, [x - 6, y - 6, w + 12, h + 12]))
}

// 7: talk to it
{
  const [bx, by] = iso(240, 150, 40)
  const bars = [10, 22, 34, 18, 28, 12, 24, 8]
  const bubble = `<path d="M${f(bx - 46)} ${f(by - 74)}h92a10 10 0 0 1 10 10v26a10 10 0 0 1-10 10h-34l-12 15-1-15h-45a10 10 0 0 1-10-10v-26a10 10 0 0 1 10-10Z" fill="#ffdb00" stroke="#111"/>${bars
    .map((h, i) => `<path d="M${f(bx - 32 + i * 9.2)} ${f(by - 51 - h / 2)}v${h}" stroke="#111" stroke-width="3" fill="none"/>`)
    .join("")}`
  save(
    "steps/7.svg",
    sheet(shell() + rug("#fff") + put([...first("white"), ...guides("white"), ...catalog("white")]) + bubble, frame)
  )
}

// 8: all of it again
{
  const foot = (x: number, z: number, side: number) => {
    const ring: V3[] = Array.from({ length: 14 }, (_, i) => {
      const a = (i / 14) * Math.PI * 2
      return [x + Math.cos(a) * 15, 1, z + side * 11 + Math.sin(a) * (Math.cos(a) > 0 ? 7 : 5)]
    })
    return poly(ring, "#111")
  }
  const steps = [34, 74, 114, 154, 194].map((x, i) => foot(x, 170 + i * 26, i % 2 ? 1 : -1)).join("")
  save(
    "steps/8.svg",
    sheet(
      shell({ fill: "#ffdb00" }) + rug("#ffdb00") + steps + put([...first("new"), ...guides("new"), ...catalog("new")]),
      frame
    )
  )
}
void readFileSync
