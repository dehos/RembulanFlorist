import { useCallback, useEffect, useState } from "react"
import { PackagePlus, Pencil, Plus, Trash2 } from "lucide-react"
import { supabase } from "@/lib/supabase"
import { num, rp } from "@/lib/utils"
import type { Bahan, Produk, Resep } from "@/lib/types"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { Input, NativeSelect } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"

export default function Stok() {
  const [seg, setSeg] = useState<"produk" | "bahan">("produk")
  const [produk, setProduk] = useState<Produk[]>([])
  const [bahan, setBahan] = useState<Bahan[]>([])
  const [resep, setResep] = useState<Resep[]>([])
  const [err, setErr] = useState("")
  const [editProduk, setEditProduk] = useState<Produk | "baru" | null>(null)
  const [editBahan, setEditBahan] = useState<Bahan | "baru" | null>(null)
  const [adjBahan, setAdjBahan] = useState<Bahan | null>(null)

  const muat = useCallback(async () => {
    const [p, b, r] = await Promise.all([
      supabase.from("fl_produk").select("*").order("nama"),
      supabase.from("fl_bahan").select("*").order("nama"),
      supabase.from("fl_resep").select("*"),
    ])
    const e = p.error || b.error || r.error
    if (e) setErr(e.message)
    setProduk((p.data as Produk[]) || [])
    setBahan((b.data as Bahan[]) || [])
    setResep((r.data as Resep[]) || [])
  }, [])

  useEffect(() => { muat() }, [muat])

  const menipis = bahan.filter((b) => Number(b.stok) <= Number(b.stok_min))

  return (
    <div className="grid grid-cols-1 gap-3">
      <div className="grid grid-cols-2 gap-2">
        <Button variant={seg === "produk" ? "default" : "outline"} onClick={() => setSeg("produk")}>Produk</Button>
        <Button variant={seg === "bahan" ? "default" : "outline"} onClick={() => setSeg("bahan")}>
          Bunga & Bahan {menipis.length > 0 && <Badge variant="warning" className="ml-1">{menipis.length}</Badge>}
        </Button>
      </div>
      {err && <p className="text-sm text-destructive">{err}</p>}

      {seg === "produk" && (
        <>
          <Button onClick={() => setEditProduk("baru")}><Plus /> Tambah produk</Button>
          {produk.length === 0 && <Card><CardContent className="py-6 text-center text-sm text-muted-foreground">Belum ada produk.</CardContent></Card>}
          {produk.map((p) => (
            <Card key={p.id}>
              <CardContent className="flex items-center gap-2 pt-4">
                <div className="min-w-0 flex-1">
                  <div className="truncate font-medium">{p.nama} {!p.aktif && <Badge variant="muted">Nonaktif</Badge>}</div>
                  <div className="text-xs text-muted-foreground">{p.kategori || "Tanpa kategori"} · {resep.filter((r) => r.produk_id === p.id).length} bahan</div>
                </div>
                <div className="font-semibold text-primary">{rp(p.harga)}</div>
                <Button variant="outline" size="icon" onClick={() => setEditProduk(p)} aria-label="Ubah"><Pencil /></Button>
              </CardContent>
            </Card>
          ))}
        </>
      )}

      {seg === "bahan" && (
        <>
          <Button onClick={() => setEditBahan("baru")}><Plus /> Tambah bunga / bahan</Button>
          {bahan.length === 0 && <Card><CardContent className="py-6 text-center text-sm text-muted-foreground">Belum ada bunga atau bahan.</CardContent></Card>}
          {bahan.map((b) => {
            const low = Number(b.stok) <= Number(b.stok_min)
            return (
              <Card key={b.id}>
                <CardContent className="flex items-center gap-2 pt-4">
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-medium">{b.nama}</div>
                    <div className="text-xs text-muted-foreground">Minimum {Number(b.stok_min)} {b.satuan}</div>
                  </div>
                  <Badge variant={low ? "destructive" : "success"}>{Number(b.stok)} {b.satuan}</Badge>
                  <Button variant="outline" size="icon" onClick={() => setAdjBahan(b)} aria-label="Tambah stok"><PackagePlus /></Button>
                  <Button variant="outline" size="icon" onClick={() => setEditBahan(b)} aria-label="Ubah"><Pencil /></Button>
                </CardContent>
              </Card>
            )
          })}
        </>
      )}

      <ProdukDialog item={editProduk} bahan={bahan} resep={resep} onClose={() => setEditProduk(null)} onSaved={muat} />
      <BahanDialog item={editBahan} onClose={() => setEditBahan(null)} onSaved={muat} />
      <AdjDialog item={adjBahan} onClose={() => setAdjBahan(null)} onSaved={muat} />
    </div>
  )
}

function ProdukDialog({ item, bahan, resep, onClose, onSaved }: { item: Produk | "baru" | null; bahan: Bahan[]; resep: Resep[]; onClose: () => void; onSaved: () => void }) {
  const [nama, setNama] = useState("")
  const [kategori, setKategori] = useState("")
  const [harga, setHarga] = useState("")
  const [aktif, setAktif] = useState(true)
  const [rows, setRows] = useState<{ bahan_id: string; qty: string }[]>([])
  const [err, setErr] = useState("")
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    setErr("")
    if (item && item !== "baru") {
      setNama(item.nama); setKategori(item.kategori); setHarga(String(item.harga)); setAktif(item.aktif)
      setRows(resep.filter((r) => r.produk_id === item.id).map((r) => ({ bahan_id: String(r.bahan_id), qty: String(r.qty) })))
    } else {
      setNama(""); setKategori(""); setHarga(""); setAktif(true); setRows([])
    }
  }, [item, resep])

  async function simpan() {
    if (!nama.trim()) return setErr("Nama produk wajib diisi")
    setBusy(true); setErr("")
    const body = { nama: nama.trim(), kategori: kategori.trim(), harga: num(harga), aktif }
    let id: number
    if (item && item !== "baru") {
      const { error } = await supabase.from("fl_produk").update(body).eq("id", item.id)
      if (error) { setBusy(false); return setErr(error.message) }
      id = item.id
    } else {
      const { data, error } = await supabase.from("fl_produk").insert(body).select("id").single()
      if (error || !data) { setBusy(false); return setErr(error?.message || "Gagal menyimpan") }
      id = data.id
    }
    const valid = rows.filter((r) => r.bahan_id && num(r.qty) > 0)
    const uniq = Array.from(new Map(valid.map((r) => [r.bahan_id, r])).values())
    const del = await supabase.from("fl_resep").delete().eq("produk_id", id)
    if (del.error) { setBusy(false); return setErr(del.error.message) }
    if (uniq.length) {
      const ins = await supabase.from("fl_resep").insert(uniq.map((r) => ({ produk_id: id, bahan_id: Number(r.bahan_id), qty: num(r.qty) })))
      if (ins.error) { setBusy(false); return setErr(ins.error.message) }
    }
    setBusy(false)
    onSaved()
    onClose()
  }

  async function hapus() {
    if (!item || item === "baru" || !confirm("Hapus produk ini? Riwayat penjualan tetap ada.")) return
    const { error } = await supabase.from("fl_produk").delete().eq("id", item.id)
    if (error) return setErr(error.message)
    onSaved()
    onClose()
  }

  return (
    <Dialog open={!!item} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{item === "baru" ? "Produk baru" : "Ubah produk"}</DialogTitle>
          <DialogDescription>Resep menentukan bahan yang berkurang otomatis saat produk terjual.</DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-1 gap-3">
          <div className="grid grid-cols-1 gap-1.5"><Label>Nama</Label><Input value={nama} onChange={(e) => setNama(e.target.value)} placeholder="Buket mawar merah" /></div>
          <div className="grid grid-cols-2 gap-2">
            <div className="grid grid-cols-1 gap-1.5"><Label>Kategori</Label><Input value={kategori} onChange={(e) => setKategori(e.target.value)} placeholder="Buket" /></div>
            <div className="grid grid-cols-1 gap-1.5"><Label>Harga</Label><Input type="number" inputMode="numeric" value={harga} onChange={(e) => setHarga(e.target.value)} /></div>
          </div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={aktif} onChange={(e) => setAktif(e.target.checked)} /> Aktif (tampil di halaman Jual)</label>

          <div className="grid grid-cols-1 gap-2">
            <Label>Resep bahan</Label>
            {rows.map((r, i) => (
              <div key={i} className="grid grid-cols-[minmax(0,1fr)_5rem_auto] gap-2">
                <NativeSelect value={r.bahan_id} onChange={(e) => setRows(rows.map((x, j) => (j === i ? { ...x, bahan_id: e.target.value } : x)))}>
                  <option value="">Pilih bahan</option>
                  {bahan.map((b) => <option key={b.id} value={b.id}>{b.nama} ({b.satuan})</option>)}
                </NativeSelect>
                <Input type="number" inputMode="decimal" placeholder="Jml" value={r.qty} onChange={(e) => setRows(rows.map((x, j) => (j === i ? { ...x, qty: e.target.value } : x)))} />
                <Button variant="outline" size="icon" onClick={() => setRows(rows.filter((_, j) => j !== i))} aria-label="Hapus baris"><Trash2 /></Button>
              </div>
            ))}
            <Button variant="secondary" size="sm" onClick={() => setRows([...rows, { bahan_id: "", qty: "1" }])}><Plus /> Tambah bahan</Button>
          </div>

          {err && <p className="text-sm text-destructive">{err}</p>}
          <div className="grid grid-cols-2 gap-2">
            {item !== "baru" ? <Button variant="destructive" onClick={hapus}>Hapus</Button> : <span />}
            <Button onClick={simpan} disabled={busy}>{busy ? "Menyimpan..." : "Simpan"}</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

function BahanDialog({ item, onClose, onSaved }: { item: Bahan | "baru" | null; onClose: () => void; onSaved: () => void }) {
  const [nama, setNama] = useState("")
  const [satuan, setSatuan] = useState("tangkai")
  const [stok, setStok] = useState("")
  const [min, setMin] = useState("")
  const [err, setErr] = useState("")
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    setErr("")
    if (item && item !== "baru") { setNama(item.nama); setSatuan(item.satuan); setStok(String(item.stok)); setMin(String(item.stok_min)) }
    else { setNama(""); setSatuan("tangkai"); setStok(""); setMin("") }
  }, [item])

  async function simpan() {
    if (!nama.trim()) return setErr("Nama wajib diisi")
    setBusy(true); setErr("")
    if (item && item !== "baru") {
      // stok diubah lewat tombol tambah stok agar tercatat; di sini hanya data dasar
      const { error } = await supabase.from("fl_bahan").update({ nama: nama.trim(), satuan: satuan.trim(), stok_min: num(min) }).eq("id", item.id)
      setBusy(false)
      if (error) return setErr(error.message)
    } else {
      const { data, error } = await supabase.from("fl_bahan").insert({ nama: nama.trim(), satuan: satuan.trim() || "tangkai", stok: num(stok), stok_min: num(min) }).select("id").single()
      if (error || !data) { setBusy(false); return setErr(error?.message || "Gagal menyimpan") }
      if (num(stok) !== 0) await supabase.from("fl_stock_moves").insert({ bahan_id: data.id, qty: num(stok), alasan: "stok awal" })
      setBusy(false)
    }
    onSaved(); onClose()
  }

  async function hapus() {
    if (!item || item === "baru" || !confirm("Hapus bahan ini? Resep yang memakainya ikut terhapus.")) return
    const { error } = await supabase.from("fl_bahan").delete().eq("id", item.id)
    if (error) return setErr(error.message)
    onSaved(); onClose()
  }

  return (
    <Dialog open={!!item} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{item === "baru" ? "Bunga / bahan baru" : "Ubah bunga / bahan"}</DialogTitle>
          <DialogDescription>{item === "baru" ? "Isi stok awal bila sudah ada." : "Untuk mengubah jumlah stok, pakai tombol tambah stok."}</DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-1 gap-3">
          <div className="grid grid-cols-1 gap-1.5"><Label>Nama</Label><Input value={nama} onChange={(e) => setNama(e.target.value)} placeholder="Mawar merah" /></div>
          <div className="grid grid-cols-2 gap-2">
            <div className="grid grid-cols-1 gap-1.5"><Label>Satuan</Label><Input value={satuan} onChange={(e) => setSatuan(e.target.value)} placeholder="tangkai" /></div>
            <div className="grid grid-cols-1 gap-1.5"><Label>Stok minimum</Label><Input type="number" inputMode="decimal" value={min} onChange={(e) => setMin(e.target.value)} /></div>
          </div>
          {item === "baru" && <div className="grid grid-cols-1 gap-1.5"><Label>Stok awal</Label><Input type="number" inputMode="decimal" value={stok} onChange={(e) => setStok(e.target.value)} /></div>}
          {err && <p className="text-sm text-destructive">{err}</p>}
          <div className="grid grid-cols-2 gap-2">
            {item !== "baru" ? <Button variant="destructive" onClick={hapus}>Hapus</Button> : <span />}
            <Button onClick={simpan} disabled={busy}>{busy ? "Menyimpan..." : "Simpan"}</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

function AdjDialog({ item, onClose, onSaved }: { item: Bahan | null; onClose: () => void; onSaved: () => void }) {
  const [qty, setQty] = useState("")
  const [alasan, setAlasan] = useState("belanja")
  const [err, setErr] = useState("")
  const [busy, setBusy] = useState(false)

  useEffect(() => { setQty(""); setAlasan("belanja"); setErr("") }, [item])

  async function simpan() {
    if (!item) return
    const q = num(qty)
    if (q === 0) return setErr("Isi jumlah (negatif untuk mengurangi)")
    setBusy(true); setErr("")
    const { data: cur, error: e1 } = await supabase.from("fl_bahan").select("stok").eq("id", item.id).single()
    if (e1 || !cur) { setBusy(false); return setErr(e1?.message || "Gagal membaca stok") }
    const { error: e2 } = await supabase.from("fl_bahan").update({ stok: Number(cur.stok) + q }).eq("id", item.id)
    if (e2) { setBusy(false); return setErr(e2.message) }
    await supabase.from("fl_stock_moves").insert({ bahan_id: item.id, qty: q, alasan })
    setBusy(false)
    onSaved(); onClose()
  }

  return (
    <Dialog open={!!item} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Ubah stok {item?.nama}</DialogTitle>
          <DialogDescription>Stok sekarang {item ? Number(item.stok) : 0} {item?.satuan}. Isi angka negatif untuk mengurangi (layu, rusak).</DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-1 gap-3">
          <Input type="number" inputMode="decimal" placeholder="Jumlah" value={qty} onChange={(e) => setQty(e.target.value)} autoFocus />
          <NativeSelect value={alasan} onChange={(e) => setAlasan(e.target.value)}>
            <option value="belanja">Belanja / masuk</option>
            <option value="layu atau rusak">Layu / rusak</option>
            <option value="koreksi">Koreksi stok</option>
          </NativeSelect>
          {err && <p className="text-sm text-destructive">{err}</p>}
          <Button onClick={simpan} disabled={busy}>{busy ? "Menyimpan..." : "Simpan"}</Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
