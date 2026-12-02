import { useEffect, useState } from "react"
import type { Session } from "@supabase/supabase-js"
import { BarChart3, Flower2, LogOut, Package, ShoppingCart, ClipboardList } from "lucide-react"
import { supabase } from "@/lib/supabase"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import Login from "@/pages/Login"
import Jual from "@/pages/Jual"
import Pesanan from "@/pages/Pesanan"
import Katalog from "@/pages/Katalog"
import Laporan from "@/pages/Laporan"

const TABS = [
  { id: "jual", label: "Jual", icon: ShoppingCart },
  { id: "pesanan", label: "Pesanan", icon: ClipboardList },
  { id: "katalog", label: "Katalog", icon: Package },
  { id: "laporan", label: "Laporan", icon: BarChart3 },
] as const
type TabId = (typeof TABS)[number]["id"]

export default function App() {
  const [session, setSession] = useState<Session | null>(null)
  const [ready, setReady] = useState(false)
  const [tab, setTab] = useState<TabId>("jual")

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
        {tab === "jual" && <Jual onSaved={() => setTab("pesanan")} />}
        {tab === "pesanan" && <Pesanan />}
        {tab === "katalog" && <Katalog />}
        {tab === "laporan" && <Laporan />}
      </main>

      <nav className="fixed inset-x-0 bottom-0 z-20 border-t bg-card pb-[env(safe-area-inset-bottom)]">
        <div className="mx-auto flex max-w-xl">
          {TABS.map((t) => {
            const Icon = t.icon
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={cn(
                  "flex flex-1 flex-col items-center gap-0.5 py-2 text-xs",
                  tab === t.id ? "font-semibold text-primary" : "text-muted-foreground"
                )}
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
