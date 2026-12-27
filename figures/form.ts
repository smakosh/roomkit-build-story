// The form a vision model fills in, with Roomkit's own generator behind it.
import { buildModel, type Spec } from "roomkit/model"
import { draw } from "roomkit/model/draw"

type Size = { w: number; d: number; h: number }
type Cell = "open" | "door" | "drawer" | "basket"
type Json = string | number | boolean | Json[] | { [key: string]: Json }

const R2 = Math.SQRT1_2
const COS30 = Math.cos(Math.PI / 6)
const iso = (x: number, y: number, z: number) => [
  R2 * (x - z) * 0.5,
  (0.5 * R2 * (x + z) - COS30 * y) * 0.5,
]
const NEXT: Record<Cell, Cell> = { open: "door", door: "drawer", drawer: "basket", basket: "open" }
const SAY: Record<Cell, string> = { open: "open", door: "a door", drawer: "two drawers", basket: "a basket" }
const COATS = {
  shelf: [
    ["White", "#f5f4f1", "paint"],
    ["Oak", "#dcb98a", "wood"],
    ["Black-brown", "#3a2d23", "wood"],
    ["Blue", "#0058a3", "paint"],
  ],
  sofa: [
    ["Green", "#5a6b34", "fabric"],
    ["Beige", "#cfc6b4", "fabric"],
    ["Rust", "#a65a3b", "fabric"],
    ["Blue", "#2f5d8c", "fabric"],
  ],
  plant: [
    ["White", "#f1efe9", "ceramic"],
    ["Black", "#2b2b2d", "plastic"],
    ["Yellow", "#ffdb00", "ceramic"],
    ["Terracotta", "#b8653f", "ceramic"],
  ],
} as const
type Kind = keyof typeof COATS

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, className = "", text = "") => {
  const node = document.createElement(tag)
  if (className) node.className = className
  if (text) node.textContent = text
  return node
}

export function form(root: HTMLElement) {
  let kind: Kind = "shelf"
  let apart = 0
  const coat: Record<Kind, number> = { shelf: 0, sofa: 0, plant: 0 }
  const shelf = {
    cols: 4,
    rows: 2,
    cells: [
      ["open", "open", "door", "open"],
      ["drawer", "open", "open", "basket"],
    ] as Cell[][],
  }
  const sofa = { seats: 3, side: "right" as "none" | "left" | "right" }
  const plant = { leaves: 11, length: 34 }

  function spec(): { spec: Spec; size: Size; json: Json } {
    const [, color, mat] = COATS[kind][coat[kind]]
    if (kind === "shelf") {
      const groups = shelf.cells.map((row) => ({
        cells: row.map((type) => (type === "drawer" ? { type, n: 2 } : { type })),
      }))
      const json = {
        family: "case",
        panel: 3.8,
        split: "rows",
        groups,
        mats: { body: [color, mat], basket: ["#b98d5c", "weave"] },
      }
      return {
        json,
        size: { w: 6.5 + 35.05 * shelf.cols, d: 39.1, h: 6.5 + 35.05 * shelf.rows },
        spec: {
          ...json,
          frame: "panel",
          base: { type: "floor", height: 0 },
          back: false,
          fronts: "inset",
          groups: groups.map((g) => ({
            size: 1,
            cells: g.cells.map((c) => ({
              size: 1,
              handle: c.type === "door" ? "knob" : c.type === "drawer" ? "knob" : "none",
              ...c,
              ...(c.type === "basket" ? { mat: "basket", n: 1 } : {}),
            })),
          })),
          mats: { ...json.mats, front: [color, mat] },
        } as unknown as Spec,
      }
    }
    if (kind === "sofa") {
      const wide = 48 + sofa.seats * 76
      const json = {
        family: "sofa",
        layout: sofa.side === "none" ? "straight" : `chaise-${sofa.side}`,
        seats: sofa.seats,
        depth: 95,
        arms: { type: "box", width: 24, height: 60 },
        back: { type: "cushion", height: 66, thickness: 20 },
        seat: { height: 45, thickness: 14 },
        base: { type: "legs", height: 4 },
        mats: { body: [color, mat], legs: ["#1f1c1a", "plastic"] },
      }
      return {
        json,
        size: { w: wide, d: sofa.side === "none" ? 95 : 163, h: 83 },
        spec: { ...json, side: 78, back: { ...json.back, cushions: sofa.seats } } as unknown as Spec,
      }
    }
    const json = {
      family: "plant",
      pot: { type: "taper", width: 24, height: 22 },
      plant: "petiole",
      leaf: { shape: "oval", length: plant.length, width: Math.round(plant.length * 0.42), count: plant.leaves },
      stems: 3,
      mats: { pot: [color, mat], leaf: ["#3a7a2c", "leaf"] },
    }
    const reach = 46 + plant.length * 0.9
    return { json, size: { w: reach, d: reach * 0.84, h: 66 + plant.length }, spec: json as unknown as Spec }
  }

  // ---- the paper

  root.classList.add("form")
  const tabs = el("div", "form-tabs")
  tabs.setAttribute("role", "group")
  tabs.setAttribute("aria-label", "What to build")
  const code = el("pre", "form-json")
  code.setAttribute("aria-label", "The filled-in form")
  const view = el("div", "form-view")
  const facts = el("p", "form-facts")
  const knobs = el("div", "form-knobs")
  const left = el("div", "form-left")
  const right = el("div", "form-right")
  left.append(tabs, code)
  right.append(view, facts, knobs)
  root.replaceChildren(left, right)

  let before: string[] = []
  const inline = (v: Json): string =>
    Array.isArray(v)
      ? `[${v.map(inline).join(", ")}]`
      : typeof v === "object"
        ? `{ ${Object.entries(v)
            .map(([k, x]) => `"${k}": ${inline(x)}`)
            .join(", ")} }`
        : JSON.stringify(v)
  function print(json: Json) {
    const rows = ["{"]
    const list = Object.entries(json as Record<string, Json>)
    list.forEach(([key, value], i) => {
      const end = i < list.length - 1 ? "," : ""
      if (key === "groups") {
        rows.push(`  "groups": [`)
        const all = value as Json[]
        all.forEach((g, k) => rows.push(`    ${inline(g)}${k < all.length - 1 ? "," : ""}`))
        rows.push(`  ]${end}`)
      } else rows.push(`  "${key}": ${inline(value)}${end}`)
    })
    rows.push("}")
    const old = new Set(before)
    code.replaceChildren(
      ...rows.map((row) => {
        const line = el("span", before.length && !old.has(row) ? "is-new" : "", row)
        const indent = /^ */.exec(row)![0].length
        line.style.setProperty("--in", `${indent}ch`)
        line.textContent = row.trimStart()
        return line
      })
    )
    before = rows
  }

  function paint() {
    const { spec: s, size, json } = spec()
    const started = performance.now()
    const model = buildModel(s, size, { interior: true })
    const [W, H] = [size.w, size.h]
    const middle = (id: string | undefined, at: readonly number[]) => {
      const kin = id ? model.parts.filter((p) => p.group === id) : []
      if (!kin.length) return at
      return [0, 1, 2].map((i) => kin.reduce((sum, p) => sum + p.at[i], 0) / kin.length)
    }
    const pulled = apart
      ? {
          ...model,
          parts: model.parts.map((p) => {
            const c = middle(p.group, p.at)
            const foot = /leg|foot/i.test(p.label)
            const by = foot
              ? [c[0] * apart * 0.4, -H * 0.24 * apart, c[2] * apart * 0.6]
              : [c[0] * apart * 0.75, Math.max(0, c[1] - H * 0.06) * apart * 0.55, c[2] * apart * 2.2]
            return { ...p, at: [p.at[0] + by[0], p.at[1] + by[1], p.at[2] + by[2]] as const }
          }),
        }
      : model
    const d = draw(pulled, "z", { flat: true })
    const ms = performance.now() - started
    const [x, y, w, h] = d.viewBox
    const pad = Math.max(w, h) * 0.05
    const hits =
      kind === "shelf" && !apart
        ? shelf.cells
            .flatMap((row, r) =>
              row.map((type, c) => {
                const edge = 3.8
                const cw = (W - edge) / shelf.cols
                const ch = (H - edge) / shelf.rows
                const [x0, x1] = [edge + c * cw, (c + 1) * cw]
                const [y1, y0] = [H - edge - r * ch, H - (r + 1) * ch]
                const points = [
                  [x0, y0],
                  [x1, y0],
                  [x1, y1],
                  [x0, y1],
                ]
                  .map(([a, b]) => iso(a, b, size.d).map((n) => n.toFixed(1)).join(","))
                  .join(" ")
                return `<polygon class="hit" points="${points}" data-r="${r}" data-c="${c}" tabindex="0" role="button" aria-label="Row ${r + 1}, column ${c + 1}: ${SAY[type]}. Press to change"/>`
              })
            )
            .join("")
        : ""
    const focus = document.activeElement as SVGElement | null
    const at = focus?.classList?.contains("hit") ? [focus.dataset.r, focus.dataset.c] : null
    view.innerHTML = `<svg viewBox="${[x - pad, y - pad, w + pad * 2, h + pad * 2].map((n) => n.toFixed(1)).join(" ")}" stroke-width=".55" stroke-linejoin="round"><g>${d.body.replaceAll("<path ", '<path vector-effect="non-scaling-stroke" ')}</g>${hits}</svg>`
    if (at) view.querySelector<SVGElement>(`[data-r="${at[0]}"][data-c="${at[1]}"]`)?.focus({ preventScroll: true })
    const cm = (n: number) => String(Math.round(n * 10) / 10)
    facts.textContent = `${cm(size.w)} × ${cm(size.d)} × ${cm(size.h)} cm. ${model.parts.length} parts, drawn in ${Math.max(1, Math.round(ms))} ms.`
    print(json)
  }

  function step(label: string, value: number, lo: number, hi: number, set: (n: number) => void, by = 1) {
    const box = el("div", "form-step")
    box.setAttribute("role", "group")
    box.setAttribute("aria-label", label)
    const less = el("button", "", "−")
    const more = el("button", "", "+")
    const out = el("b", "", String(value))
    less.type = more.type = "button"
    less.setAttribute("aria-label", `Fewer: ${label}`)
    more.setAttribute("aria-label", `More: ${label}`)
    const go = (n: number) => {
      value = Math.min(hi, Math.max(lo, n))
      out.textContent = String(value)
      less.disabled = value <= lo
      more.disabled = value >= hi
      set(value)
      paint()
    }
    less.onclick = () => go(value - by)
    more.onclick = () => go(value + by)
    less.disabled = value <= lo
    more.disabled = value >= hi
    box.append(el("span", "", label), less, out, more)
    return box
  }

  function choice<T extends string>(label: string, list: [T, string][], now: T, set: (v: T) => void) {
    const box = el("div", "form-pick")
    box.setAttribute("role", "group")
    box.setAttribute("aria-label", label)
    for (const [value, name] of list) {
      const b = el("button", "", name)
      b.type = "button"
      b.setAttribute("aria-pressed", String(value === now))
      b.onclick = () => {
        now = value
        box.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)))
        set(value)
        paint()
      }
      box.append(b)
    }
    return box
  }

  function tools() {
    const list: HTMLElement[] = []
    if (kind === "shelf") {
      const fit = () => {
        shelf.cells = Array.from({ length: shelf.rows }, (_, r) =>
          Array.from({ length: shelf.cols }, (_, c) => shelf.cells[r]?.[c] ?? "open")
        )
      }
      list.push(
        step("Columns", shelf.cols, 1, 5, (n) => {
          shelf.cols = n
          fit()
        }),
        step("Rows", shelf.rows, 1, 5, (n) => {
          shelf.rows = n
          fit()
        })
      )
    }
    if (kind === "sofa")
      list.push(
        step("Seats", sofa.seats, 2, 5, (n) => (sofa.seats = n)),
        choice(
          "Chaise",
          [
            ["none", "Straight"],
            ["left", "Left"],
            ["right", "Right"],
          ],
          sofa.side,
          (v) => (sofa.side = v)
        )
      )
    if (kind === "plant")
      list.push(
        step("Leaves", plant.leaves, 3, 40, (n) => (plant.leaves = n), 4),
        step("Length", plant.length, 18, 58, (n) => (plant.length = n), 8)
      )
    const swatches = el("div", "form-coats")
    swatches.setAttribute("role", "group")
    swatches.setAttribute("aria-label", "Colour")
    COATS[kind].forEach(([name, color], i) => {
      const b = el("button")
      b.type = "button"
      b.style.setProperty("--c", color)
      b.setAttribute("aria-label", name)
      b.setAttribute("aria-pressed", String(i === coat[kind]))
      b.onclick = () => {
        coat[kind] = i
        swatches.querySelectorAll("button").forEach((x, k) => x.setAttribute("aria-pressed", String(k === i)))
        paint()
      }
      swatches.append(b)
    })
    const pull = el("label", "form-pull")
    const range = el("input")
    range.type = "range"
    range.min = "0"
    range.max = "100"
    range.value = String(apart * 100)
    range.oninput = () => {
      apart = Number(range.value) / 100
      paint()
    }
    pull.append(el("span", "", "Take it apart"), range)
    knobs.replaceChildren(...list, swatches, ...(kind === "plant" ? [] : [pull]))
  }

  function show(next: Kind) {
    kind = next
    apart = 0
    before = []
    tabs.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.kind === next)))
    tools()
    paint()
  }
  for (const [value, name] of [
    ["shelf", "Shelf"],
    ["sofa", "Sofa"],
    ["plant", "Plant"],
  ] as const) {
    const b = el("button", "", name)
    b.type = "button"
    b.dataset.kind = value
    b.onclick = () => show(value)
    tabs.append(b)
  }
  const turn = (target: EventTarget | null) => {
    const hit = (target as Element | null)?.closest<SVGElement>(".hit")
    if (!hit) return false
    const [r, c] = [Number(hit.dataset.r), Number(hit.dataset.c)]
    shelf.cells[r][c] = NEXT[shelf.cells[r][c]]
    view.classList.add("is-used")
    paint()
    return true
  }
  view.addEventListener("click", (e) => turn(e.target))
  view.addEventListener("keydown", (e) => {
    if ((e.key === "Enter" || e.key === " ") && turn(e.target)) {
      e.preventDefault()
      e.stopPropagation()
    }
  })
  show("shelf")
  new ResizeObserver(() => root.classList.toggle("narrow", root.offsetWidth < 620)).observe(root)
}

document.querySelectorAll<HTMLElement>("[data-form]").forEach(form)
