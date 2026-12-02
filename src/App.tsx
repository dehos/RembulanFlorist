import { useCallback, useEffect, useRef, useState } from "react"
import type { Session } from "@supabase/supabase-js"
import { ClipboardList, Flower2, LogOut, Package, ShoppingCart } from "lucide-react"
import { supabase } from "@/lib/supabase"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import Login from "@/pages/Login"
import Jual from "@/pages/Jual"
import Riwayat from "@/pages/Riwayat"
import Katalog from "@/pages/Katalog"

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

  if (!ready) return <div className="p-6 text-center text-muted-foreground">Memuat...</div>
  if (!session) return <Login />

  return (
    <div className="mx-auto flex min-h-screen max-w-xl flex-col">
      <header className="sticky top-0 z-10 flex items-center justify-between bg-primary px-4 py-3 text-primary-foreground">
        <div className="flex items-center gap-2 font-semibold">
          <Flower2 className="h-5 w-5" /> Penjualan Florist
        </div>
        <Button variant="ghost" size="icon" className="text-primary-foreground hover:bg-white/20 hover:text-primary-foreground" onClick={() => supabase.auth.signOut()} aria-label="Keluar">
          <LogOut />
        </Button>
      </header>

      <main className="flex-1 p-3 pb-24">
        {tab === "jual" && <Jual onToast={tampilToast} />}
        {tab === "riwayat" && <Riwayat onToast={tampilToast} />}
        {tab === "katalog" && <Katalog />}
      </main>

      {toast && (
        <div className="pointer-events-none fixed inset-x-0 top-16 z-50 flex justify-center px-4">
          <div className="rounded-full bg-foreground px-4 py-2 text-sm font-medium text-background shadow-lg">{toast}</div>
        </div>
      )}

      <nav className="fixed inset-x-0 bottom-0 z-20 border-t bg-card pb-[env(safe-area-inset-bottom)]">
        <div className="mx-auto flex max-w-xl">
          {TABS.map((t) => {
            const Icon = t.icon
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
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
