import { useEffect, useState } from "react"
import { supabase } from "@/lib/supabase"
import type { Pengaturan } from "@/lib/types"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

export default function PengaturanNota() {
  const [f, setF] = useState<Pengaturan>({ alamat: "", telepon: "", penutup: "Terima kasih 🌸" })
  const [pesan, setPesan] = useState("")
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    supabase.from("fl_pengaturan").select("alamat,telepon,penutup").eq("id", 1).maybeSingle().then(({ data }) => data && setF(data as Pengaturan))
  }, [])

  async function simpan() {
    setBusy(true)
    const { error } = await supabase.from("fl_pengaturan").upsert({ id: 1, ...f })
    setBusy(false)
    setPesan(error ? error.message : "Tersimpan")
    setTimeout(() => setPesan(""), 2000)
  }

  return (
    <Card>
      <CardContent className="grid grid-cols-1 gap-3 pt-4">
        <div className="font-semibold">Pengaturan nota</div>
        <div className="grid grid-cols-1 gap-1.5"><Label>Alamat toko</Label><Input value={f.alamat} onChange={(e) => setF({ ...f, alamat: e.target.value })} placeholder="Jl. ... Jember" /></div>
        <div className="grid grid-cols-1 gap-1.5"><Label>Telepon / WhatsApp toko</Label><Input type="tel" inputMode="tel" value={f.telepon} onChange={(e) => setF({ ...f, telepon: e.target.value })} placeholder="0812..." /></div>
        <div className="grid grid-cols-1 gap-1.5"><Label>Teks penutup</Label><Input value={f.penutup} onChange={(e) => setF({ ...f, penutup: e.target.value })} placeholder="Terima kasih 🌸" /></div>
        <div className="flex items-center gap-3">
          <Button onClick={simpan} disabled={busy}>{busy ? "Menyimpan..." : "Simpan"}</Button>
          {pesan && <span className="text-sm text-muted-foreground">{pesan}</span>}
        </div>
      </CardContent>
    </Card>
  )
}
