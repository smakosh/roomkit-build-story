// Pictures that are photographs of a page: the plain drawing and the share image.
//   ROOMKIT=../roomkit node scripts/shots.mjs   (with the slides on http://127.0.0.1:8801)
import { readFileSync } from "node:fs"
import { createRequire } from "node:module"
import { join, resolve } from "node:path"

const need = createRequire(join(resolve(process.env.ROOMKIT ?? "../roomkit"), "package.json"))
const { chromium } = need("@playwright/test")
const sharp = need("sharp")
const base = process.env.BASE ?? "http://127.0.0.1:8801"
const cover = readFileSync("img/cover.svg", "utf8")
const browser = await chromium.launch()

{
  const page = await browser.newPage({ viewport: { width: 1200, height: 1000 } })
  await page.setContent(`<style>html,body{margin:0;background:transparent}svg{display:block;width:1200px;height:auto}.guide{display:none}</style>${cover}`)
  const png = await page.locator("svg").screenshot({ omitBackground: true })
  await sharp(png).trim().webp({ quality: 86 }).toFile("img/drawing.webp")
}
{
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 2 })
  await page.goto(`${base}/figures/form.html`)
  await page.setContent(
    `<link rel="stylesheet" href="${base}/kit.css"><style>body{width:1200px;height:630px;background:#0058a3;color:#fff;overflow:hidden;position:relative}h1{position:absolute;left:64px;top:150px;font-size:104px;line-height:.9;letter-spacing:-.05em}h1 b{color:#ffdb00;font-weight:800}p{position:absolute;left:66px;top:474px;font-size:29px;font-weight:600;line-height:1.35}.mark{position:absolute;left:64px;top:56px;display:flex;gap:14px;align-items:center;font-weight:800;font-size:38px;letter-spacing:-.055em}.mark img{width:52px}.art{position:absolute;right:-26px;top:-6px;width:700px}.art svg{width:100%;height:auto;overflow:visible}.part{transform:translate(var(--x),var(--y))}.guide{fill:none;stroke:#fff;stroke-width:.8;stroke-dasharray:3 3;opacity:.8}</style><div class="art">${cover}</div><div class="mark"><img src="${base}/img/mark.svg">roomkit</div><h1>Some<br>assembly<br><b>required</b></h1><p>What it took to build a 3D room planner<br>with 5,206 real IKEA pieces</p>`
  )
  await page.evaluate(() => document.fonts.ready)
  await page.waitForTimeout(500)
  await sharp(await page.screenshot()).resize(1200, 630).jpeg({ quality: 88, mozjpeg: true }).toFile("img/og.jpg")
}
await browser.close()
