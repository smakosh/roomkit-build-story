import { execFileSync } from "node:child_process"
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { createRequire } from "node:module"
import { join } from "node:path"

import { buildModel, draw, OUT, PRODUCTS, wants } from "./art"

const KIT = process.cwd()
const sharp = createRequire(join(KIT, "package.json"))("sharp")
const load = (path: string) => import(join(KIT, path))
const PHOTOS = ".cache/ikea/img"
// The last version that stretched stock models.
const OLD = "287cd5f"

const photo = async (id: string, to: string, size = 440) =>
  sharp(`${PHOTOS}/${id}.jpg`).resize(size, size, { fit: "contain", background: "#fff" }).webp({ quality: 82 }).toFile(to)

function ours(id: string) {
  const p = PRODUCTS.get(`ikea-${id}`) as any
  const d = draw(buildModel(p.spec, p.dims, { interior: false }), "z", { flat: true })
  const [x, y, w, h] = d.viewBox
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${w} ${h}" stroke-width=".7" stroke-linejoin="round">${d.body.replaceAll("<path ", '<path vector-effect="non-scaling-stroke" ')}</svg>`
}

function october(id: string) {
  const svg = execFileSync("git", ["show", `${OLD}:public/ikea/ikea-${id}.svg`], { encoding: "utf8" })
  const m = /<symbol id="[^"]+-z" viewBox="([^"]+)"[^>]*>([\s\S]*?)<\/symbol>/.exec(svg)!
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${m[1]}" stroke-width=".7" stroke-linejoin="round">${m[2]}</svg>`
}

const COMPARE = ["s59305928", "20355434", "30349329", "20631663", "80349671", "s19324995", "50519764", "s59574459"]
if (wants("compare")) {
  mkdirSync(join(OUT, "compare"), { recursive: true })
  for (const id of COMPARE) {
    await photo(id, join(OUT, "compare", `${id}-photo.webp`))
    writeFileSync(join(OUT, "compare", `${id}-october.svg`), october(id))
    writeFileSync(join(OUT, "compare", `${id}-now.svg`), ours(id))
  }
  console.log("compare", COMPARE.length)
}

const GRADED = (process.env.GRADED ?? "").split(",").filter(Boolean)
if (GRADED.length) {
  mkdirSync(join(OUT, "graded"), { recursive: true })
  for (const id of GRADED) {
    if (!existsSync(`${PHOTOS}/${id}.jpg`)) continue
    await photo(id, join(OUT, "graded", `${id}-photo.webp`), 360)
    writeFileSync(join(OUT, "graded", `${id}-now.svg`), ours(id))
  }
  console.log("graded", GRADED.length)
}

if (wants("rooms")) {
  const { compose } = await load("lib/layout/index.ts")
  const { sceneSvg, bestQuarter } = await load("lib/scene/index.ts")
  const { PALETTES, ROOM_OPTIONS } = await load("lib/options.ts")
  const { sampleRoom } = await load("scripts/layout-audit.ts")
  const { chromium } = await load("node_modules/@playwright/test/index.mjs")
  const seeds = JSON.parse(process.env.SEEDS ?? "{}")
  const colours = Object.values(PALETTES) as any[]
  mkdirSync(join(OUT, "rooms"), { recursive: true })
  const browser = await chromium.launch()
  const page = await browser.newPage({ viewport: { width: 640, height: 640 } })
  for (const [i, room] of (ROOM_OPTIONS as any[]).entries()) {
    const c = compose(room.value, sampleRoom(room.value, seeds[room.value] ?? 3))
    const { svg } = sceneSvg(c, { palette: colours[i % colours.length].colors, uid: `r${i}`, quarter: bestQuarter(c), photos: false })
    await page.setContent(`<style>body{margin:0;background:transparent}svg{display:block;width:640px;height:auto}</style>${svg}`)
    const png = await page.locator("svg").first().screenshot({ omitBackground: true })
    await sharp(png).webp({ quality: 84 }).toFile(join(OUT, "rooms", `${room.value}.webp`))
  }
  await browser.close()
  console.log("rooms", (ROOM_OPTIONS as any[]).map((r) => r.value).join(" "))
}
void readFileSync
