import { useEffect, useState } from "react"
import { CalendarDays, ChevronLeft, ChevronRight, X } from "lucide-react"
import { cn, hariIni, tglId } from "@/lib/utils"

const BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"]
const HARI = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"]
const pad = (n: number) => String(n).padStart(2, "0")

function Nav({ label, onPrev, onNext }: { label: string; onPrev: () => void; onNext: () => void }) {
  return (
    <div className="flex items-center justify-between">
      <button type="button" onClick={onPrev} aria-label="Sebelumnya" className="flex h-9 w-9 items-center justify-center rounded-md hover:bg-accent">
        <ChevronLeft className="h-4 w-4" />
      </button>
      <div className="text-sm font-semibold">{label}</div>
      <button type="button" onClick={onNext} aria-label="Berikutnya" className="flex h-9 w-9 items-center justify-center rounded-md hover:bg-accent">
        <ChevronRight className="h-4 w-4" />
      </button>
    </div>
  )
}

/** Pemilih tanggal bertema; kalender terbuka di bawah kolom (tanpa popup bawaan browser). value = "YYYY-MM-DD" */
export function DatePicker({
  value,
  onChange,
  placeholder = "Pilih tanggal",
  clearable = false,
}: {
  value: string
  onChange: (v: string) => void
  placeholder?: string
  clearable?: boolean
}) {
  const [open, setOpen] = useState(false)
  const acuan = () => (value ? new Date(value + "T00:00:00") : new Date())
  const [view, setView] = useState(() => ({ y: acuan().getFullYear(), m: acuan().getMonth() }))

  useEffect(() => {
    if (open) {
      const b = acuan()
      setView({ y: b.getFullYear(), m: b.getMonth() })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  const geser = (d: number) =>
    setView((v) => {
      const n = new Date(v.y, v.m + d, 1)
      return { y: n.getFullYear(), m: n.getMonth() }
    })

  const offset = (new Date(view.y, view.m, 1).getDay() + 6) % 7 // minggu mulai Senin
  const jumlah = new Date(view.y, view.m + 1, 0).getDate()
  const sel: (number | null)[] = [...Array(offset).fill(null), ...Array.from({ length: jumlah }, (_, i) => i + 1)]
  const hari = hariIni()

  return (
    <div className="grid grid-cols-1 gap-2">
      <div className="flex gap-2">
        <button
          type="button"
          data-slot="input"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          className={cn(
            "flex h-10 min-w-0 flex-1 items-center gap-2 rounded-md border border-input bg-card px-3 text-left text-base shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:text-sm",
            !value && "text-muted-foreground"
          )}
        >
          <CalendarDays className="h-4 w-4 shrink-0 text-muted-foreground" />
          <span className="truncate">{value ? tglId(value) : placeholder}</span>
        </button>
        {clearable && value && (
          <button type="button" onClick={() => onChange("")} aria-label="Hapus tanggal" className="flex h-10 w-10 items-center justify-center rounded-md border border-input bg-card hover:bg-accent">
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {open && (
        <div data-slot="card" className="grid grid-cols-1 gap-2 rounded-xl border bg-card p-3 shadow-sm">
          <Nav label={`${BULAN[view.m]} ${view.y}`} onPrev={() => geser(-1)} onNext={() => geser(1)} />
          <div className="grid grid-cols-7 text-center text-xs text-muted-foreground">
            {HARI.map((h) => <div key={h} className="py-1">{h}</div>)}
          </div>
          <div className="grid grid-cols-7 gap-y-1">
            {sel.map((d, i) => {
              if (!d) return <div key={"k" + i} />
              const iso = `${view.y}-${pad(view.m + 1)}-${pad(d)}`
              const dipilih = iso === value
              return (
                <button
                  key={iso}
                  type="button"
                  onClick={() => { onChange(iso); setOpen(false) }}
                  className={cn(
                    "mx-auto flex h-9 w-9 items-center justify-center rounded-full text-sm",
                    dipilih ? "bg-primary font-semibold text-primary-foreground" : "hover:bg-accent",
                    !dipilih && iso === hari && "border border-primary text-primary"
                  )}
                >
                  {d}
                </button>
              )
            })}
          </div>
          <button
            type="button"
            onClick={() => { onChange(hari); setOpen(false) }}
            className="rounded-md py-2 text-sm font-medium text-primary hover:bg-accent"
          >
            Hari ini
          </button>
        </div>
      )}
    </div>
  )
}

/** Pemilih bulan bertema dengan panah. value = "YYYY-MM" */
export function MonthPicker({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [y, m] = value.split("-").map(Number)
  const geser = (d: number) => {
    const n = new Date(y, m - 1 + d, 1)
    onChange(`${n.getFullYear()}-${pad(n.getMonth() + 1)}`)
  }
  return (
    <div data-slot="input" className="rounded-md border border-input bg-card px-1 shadow-xs">
      <Nav label={`${BULAN[m - 1]} ${y}`} onPrev={() => geser(-1)} onNext={() => geser(1)} />
    </div>
  )
}
