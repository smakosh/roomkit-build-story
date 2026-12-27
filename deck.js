const root = document.documentElement
const slides = [...document.querySelectorAll(".slide")]
const tape = document.querySelector(".tape ol")
const tip = document.getElementById("tip")
const contents = document.getElementById("contents")
const phone = matchMedia("(max-width: 820px), (max-height: 480px), (max-aspect-ratio: 1/1)")
const still = matchMedia("(prefers-reduced-motion: reduce)")
const flow = () => root.classList.contains("flow")
let now = 0

slides.forEach((slide, i) => {
  const title = slide.dataset.title
  const button = document.createElement("button")
  button.type = "button"
  button.textContent = String(i + 1)
  button.setAttribute("aria-label", `${i + 1}: ${title}`)
  button.onclick = () => go(i)
  const point = () => {
    const box = button.getBoundingClientRect()
    tip.textContent = title
    const half = tip.offsetWidth / 2 + 8
    tip.style.left = `${Math.min(innerWidth - half, Math.max(half, box.left + box.width / 2))}px`
    tip.classList.add("on")
  }
  button.onpointerenter = button.onfocus = point
  button.onpointerleave = button.onblur = () => tip.classList.remove("on")
  const item = document.createElement("li")
  item.append(button)
  tape.append(item)
  const link = document.createElement("a")
  link.href = `#${slide.id}`
  link.innerHTML = `<b>${i + 1}</b>`
  link.append(title)
  link.onclick = (e) => {
    e.preventDefault()
    contents.close()
    go(i)
  }
  const row = document.createElement("li")
  row.append(link)
  contents.querySelector("ol").append(row)
})

const loops = (slide, on) =>
  slide.querySelectorAll("video[data-loop]").forEach((video) => {
    if (on && !still.matches) video.play().catch(() => {})
    else video.pause()
  })

function settle() {
  slides.forEach((slide, i) => {
    const on = i === now
    slide.classList.toggle("on", on)
    if (flow()) slide.removeAttribute("inert")
    else {
      slide.toggleAttribute("inert", !on)
      loops(slide, on)
      if (!on) slide.querySelectorAll("video[controls]").forEach((v) => v.pause())
    }
  })
  tape.querySelectorAll("button").forEach((b, i) => (i === now ? b.setAttribute("aria-current", "true") : b.removeAttribute("aria-current")))
  document.querySelector('[data-go="-1"]').disabled = now === 0
  document.querySelector('[data-go="1"]').disabled = now === slides.length - 1
  document.body.style.background = flow() ? "" : getComputedStyle(slides[now]).backgroundColor
}

function go(i, quiet) {
  now = Math.min(slides.length - 1, Math.max(0, i))
  if (!quiet) history.replaceState(null, "", now ? `#${slides[now].id}` : location.pathname + location.search)
  if (flow()) slides[now].scrollIntoView({ behavior: still.matches || quiet ? "instant" : "smooth" })
  settle()
}

function fit() {
  const was = flow()
  root.classList.toggle("flow", phone.matches)
  const tall = innerHeight - document.querySelector(".tape").offsetHeight
  root.style.setProperty("--s", String(Math.min(innerWidth / 1600, tall / 900)))
  if (was !== flow()) go(now, true)
}

// Until December the slides had numbers. An old link still finds its subject.
const OLD = "cover steps before line how engines rooms voice photo rooms home manuals manuals manuals engines how steps bill broke-october broke-october film end end".split(" ")
const fromHash = () => {
  const name = decodeURIComponent(location.hash.slice(1))
  return Math.max(0, slides.findIndex((s) => s.id === (OLD[Number(name) - 1] ?? name)))
}

addEventListener("resize", fit)
addEventListener("hashchange", () => go(fromHash(), true))
addEventListener("keydown", (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return
  if (e.key === "o") return contents.open ? contents.close() : contents.showModal()
  if (contents.open || flow() || e.target.closest?.("input, video, [role=button]")) return
  if (e.key === " " && e.target.closest?.("button, a")) return
  if (["ArrowRight", "ArrowDown", "PageDown", " "].includes(e.key)) e.preventDefault(), go(now + 1)
  if (["ArrowLeft", "ArrowUp", "PageUp"].includes(e.key)) e.preventDefault(), go(now - 1)
  if (e.key === "Home") go(0)
  if (e.key === "End") go(slides.length - 1)
  if (e.key === "f") document.fullscreenElement ? document.exitFullscreen() : root.requestFullscreen?.()
})
document.querySelectorAll("[data-go]").forEach((b) => (b.onclick = () => go(now + Number(b.dataset.go))))
document.querySelectorAll("[data-open]").forEach((b) => (b.onclick = () => contents.showModal()))
contents.addEventListener("click", (e) => e.target === contents && contents.close())

let from = null
addEventListener("pointerdown", (e) => {
  from = e.pointerType === "touch" && !flow() && !e.target.closest("input, video, .form, dialog") ? [e.clientX, e.clientY] : null
})
addEventListener("pointerup", (e) => {
  if (!from) return
  const [dx, dy] = [e.clientX - from[0], e.clientY - from[1]]
  from = null
  if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) go(now + (dx < 0 ? 1 : -1))
})

const seen = new IntersectionObserver(
  (list) => {
    if (flow()) for (const entry of list) loops(entry.target, entry.isIntersecting)
  },
  { threshold: 0.25 }
)
slides.forEach((s) => seen.observe(s))

// The room on the cover comes apart and goes back together.
{
  const box = document.querySelector(".stage-art")
  const button = document.querySelector(".art")
  const say = button.lastElementChild
  const svg = await fetch(box.dataset.inline).then((r) => (r.ok ? r.text() : ""))
  if (svg) {
    box.innerHTML = svg
    box.classList.add("apart")
    const turn = (apart) => {
      box.classList.toggle("apart", apart)
      say.textContent = apart ? "Tap the room to put it together" : "Tap the room to take it apart"
    }
    if (still.matches) turn(false)
    else setTimeout(() => turn(false), 1500)
    button.onclick = () => turn(!box.classList.contains("apart"))
  }
}

document.querySelectorAll(".slider").forEach((slider) => {
  const input = slider.querySelector("input")
  const cut = () => {
    slider.style.setProperty("--cut", `${input.value}%`)
    slider.querySelectorAll(".pin").forEach((pin) => (pin.style.opacity = Number(pin.dataset.x) > Number(input.value) ? 1 : 0))
  }
  input.addEventListener("input", cut)
  cut()
})

fit()
go(fromHash(), true)
