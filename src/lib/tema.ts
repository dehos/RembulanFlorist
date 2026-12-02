export type Tema = "skeu" | "klasik"

const KEY = "florist-tema"

export function bacaTema(): Tema {
  try {
    return localStorage.getItem(KEY) === "klasik" ? "klasik" : "skeu"
  } catch {
    return "skeu"
  }
}

export function terapkanTema(t: Tema) {
  document.documentElement.dataset.theme = t
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", t === "skeu" ? "#e9e3d4" : "#be185d")
  try {
    localStorage.setItem(KEY, t)
  } catch {
    /* penyimpanan diblokir: tema tetap berlaku untuk sesi ini */
  }
}
