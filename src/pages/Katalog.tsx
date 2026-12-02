import { useCallback, useEffect, useState } from "react"
import { Plus } from "lucide-react"
import { supabase } from "@/lib/supabase"
import { num, rp } from "@/lib/utils"
import type { Produk } from "@/lib/types"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import Konfirmasi from "@/components/Konfirmasi"
import PengaturanNota from "@/components/PengaturanNota"

export default function Katalog() {
  const [produk, setProduk] = useState<Produk[]>([])
  const [edit, setEdit] = useState<Produk | "baru" | null>(null)
  const [err, setErr] = useState("")

  const muat = useCallback(async () => {
    const { data, error } = await supabase.from("fl_produk").select("*").order("nama").order("warna_cello")
    if (error) setErr(error.message)
    setProduk((data as Produk[]) || [])
  }, [])

  useEffect(() => { muat() }, [muat])

  return (
    <div className="grid grid-cols-1 gap-3">
      <Button onClick={() => setEdit("baru")}><Plus /> Tambah ke katalog</Button>
      {err && <p className="text-sm text-destructive">{err}</p>}
      {produk.length === 0 && (
        <Card><CardContent className="py-6 text-center text-sm text-muted-foreground">Katalog masih kosong. Tambahkan bunga, warna cello, dan harganya.</CardContent></Card>
      )}
      {produk.map((p) => (
        <button key={p.id} onClick={() => setEdit(p)} data-slot="tile" className="flex items-center gap-3 rounded-xl border bg-card p-3 text-left shadow-sm">
          <div className="min-w-0 flex-1">
            <div className="truncate font-medium">{p.nama}</div>
            <div className="text-xs text-muted-foreground">{p.warna_cello ? `Cello ${p.warna_cello}` : "Tanpa warna cello"}</div>
          </div>
          <div className="whitespace-nowrap font-semibold text-primary">{rp(p.harga)}</div>
        </button>
      ))}
      <PengaturanNota />
      <ProdukDialog item={edit} onClose={() => setEdit(null)} onSaved={muat} />
    </div>
  )
}

function ProdukDialog({ item, onClose, onSaved }: { item: Produk | "baru" | null; onClose: () => void; onSaved: () => void }) {
  const [nama, setNama] = useState("")
  const [warna, setWarna] = useState("")
  const [harga, setHarga] = useState("")
  const [err, setErr] = useState("")
  const [busy, setBusy] = useState(false)
  const [tanyaHapus, setTanyaHapus] = useState(false)

  useEffect(() => {
    setErr("")
    if (item && item !== "baru") { setNama(item.nama); setWarna(item.warna_cello); setHarga(String(item.harga)) }
    else { setNama(""); setWarna(""); setHarga("") }
  }, [item])

  async function simpan() {
    if (!nama.trim()) return setErr("Nama bunga wajib diisi")
    setBusy(true); setErr("")
    const body = { nama: nama.trim(), warna_cello: warna.trim(), harga: num(harga), aktif: true }
    const { error } =
      item && item !== "baru"
        ? await supabase.from("fl_produk").update(body).eq("id", item.id)
        : await supabase.from("fl_produk").insert(body)
    setBusy(false)
    if (error) return setErr(error.message)
    onSaved()
    onClose()
  }

  async function hapus() {
    if (!item || item === "baru") return
    const { error } = await supabase.from("fl_produk").delete().eq("id", item.id)
    if (error) return setErr(error.message)
    onSaved()
    onClose()
  }

  return (
    <Dialog open={!!item} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{item === "baru" ? "Tambah ke katalog" : "Ubah katalog"}</DialogTitle>
          <DialogDescription>Satu baris = satu bunga dengan satu warna cello.</DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-1 gap-3">
          <div className="grid grid-cols-1 gap-1.5"><Label>Bunga</Label><Input value={nama} onChange={(e) => setNama(e.target.value)} placeholder="Mawar merah" /></div>
          <div className="grid grid-cols-1 gap-1.5"><Label>Warna cello</Label><Input value={warna} onChange={(e) => setWarna(e.target.value)} placeholder="Hitam" /></div>
          <div className="grid grid-cols-1 gap-1.5"><Label>Harga</Label><Input type="number" inputMode="numeric" value={harga} onChange={(e) => setHarga(e.target.value)} placeholder="150000" /></div>
          {err && <p className="text-sm text-destructive">{err}</p>}
          <div className="grid grid-cols-2 gap-2">
            {item !== "baru" ? <Button variant="destructive" onClick={() => setTanyaHapus(true)}>Hapus</Button> : <span />}
            <Button onClick={simpan} disabled={busy}>{busy ? "Menyimpan..." : "Simpan"}</Button>
          </div>
        </div>
        <Konfirmasi
          open={tanyaHapus}
          judul="Hapus dari katalog?"
          deskripsi="Riwayat penjualan tetap ada."
          onOk={() => { setTanyaHapus(false); hapus() }}
          onClose={() => setTanyaHapus(false)}
        />
      </DialogContent>
    </Dialog>
  )
}
