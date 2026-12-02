import { useCallback, useEffect, useRef, useState } from "react"
import type { Session } from "@supabase/supabase-js"
import { ClipboardList, LogOut, Package, Palette, ShoppingCart } from "lucide-react"
import { supabase } from "@/lib/supabase"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import Login from "@/pages/Login"
import Jual from "@/pages/Jual"
import Riwayat from "@/pages/Riwayat"
import Katalog from "@/pages/Katalog"
import { bacaTema, terapkanTema, type Tema } from "@/lib/tema"

const TABS = [
  { id: "jual", label: "Jual", icon: ShoppingCart },
  { id: "riwayat", label: "Riwayat", icon: ClipboardList },
  { id: "katalog", label: "Katalog", icon: Package },
] as const
type TabId = (typeof TABS)[number]["id"]

export default function App() {
  const [session, setSession] = useState<Session | null>(null)
  const [ready, setReady] = useState(false)
  const [tab, setTab] = useState<TabId>("jual")
  const [toast, setToast] = useState("")
  const [editId, setEditId] = useState<number | null>(null)
  const [tema, setTema] = useState<Tema>(bacaTema())
  const timer = useRef<ReturnType<typeof setTimeout>>()

  const tampilToast = useCallback((m: string) => {
    setToast(m)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setToast(""), 2200)
  }, [])

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setReady(true)
    })
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => sub.subscription.unsubscribe()
  }, [])

  function gantiTema() {
    const t: Tema = tema === "skeu" ? "klasik" : "skeu"
    terapkanTema(t)
    setTema(t)
  }

  if (!ready) return <div className="p-6 text-center text-muted-foreground">Memuat...</div>
  if (!session) return <Login />

  return (
    <div className="mx-auto flex min-h-screen max-w-xl flex-col">
      <header className="app-header sticky top-0 z-10 flex items-center justify-between bg-primary px-4 py-2 text-primary-foreground">
        <div className="flex min-w-0 items-center gap-2 font-semibold">
          <img src={`${import.meta.env.BASE_URL}icon-192.png`} alt="" className="h-9 w-9 shrink-0 rounded-full ring-1 ring-black/30" />
          <span className="truncate">Rembulan Florist</span>
        </div>
        <div className="flex shrink-0 items-center">
          <Button variant="ghost" size="icon" className="text-primary-foreground hover:bg-white/20 hover:text-primary-foreground" onClick={gantiTema} aria-label="Ganti tema">
            <Palette />
          </Button>
          <Button variant="ghost" size="icon" className="text-primary-foreground hover:bg-white/20 hover:text-primary-foreground" onClick={() => supabase.auth.signOut()} aria-label="Keluar">
            <LogOut />
          </Button>
        </div>
      </header>

      <main className="flex-1 p-3 pb-24">
        {tab === "jual" && <Jual key={editId ?? "baru"} onToast={tampilToast} editId={editId} onSelesai={() => { if (editId) setTab("riwayat"); setEditId(null) }} />}
        {tab === "riwayat" && <Riwayat onToast={tampilToast} onUbah={(id) => { setEditId(id); setTab("jual") }} />}
        {tab === "katalog" && <Katalog />}
      </main>

      {toast && (
        <div className="pointer-events-none fixed inset-x-0 top-16 z-50 flex justify-center px-4">
          <div className="rounded-full bg-foreground px-4 py-2 text-sm font-medium text-background shadow-lg">{toast}</div>
        </div>
      )}

      <nav className="app-nav fixed inset-x-0 bottom-0 z-20 border-t bg-card pb-[env(safe-area-inset-bottom)]">
        <div className="mx-auto flex max-w-xl">
          {TABS.map((t) => {
            const Icon = t.icon
            return (
              <button
                key={t.id}
                onClick={() => { setEditId(null); setTab(t.id) }}
                data-active={tab === t.id}
                className={cn("flex flex-1 flex-col items-center gap-0.5 py-2 text-xs", tab === t.id ? "font-semibold text-primary" : "text-muted-foreground")}
              >
                <Icon className="h-5 w-5" />
                {t.label}
              </button>
            )
          })}
        </div>
      </nav>
    </div>
  )
}
