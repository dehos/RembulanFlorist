import { useCallback, useEffect, useRef, useState } from "react"
import { Flower2, ImagePlus, Pencil, Plus } from "lucide-react"
import { supabase } from "@/lib/supabase"
import { kecilkan, num, rp } from "@/lib/utils"
import type { Produk } from "@/lib/types"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input, Textarea } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import Konfirmasi from "@/components/Konfirmasi"
import PengaturanNota from "@/components/PengaturanNota"

const BUCKET = "fl-foto"
const jalurFoto = (url: string) => (url.includes(`/${BUCKET}/`) ? decodeURIComponent(url.split(`/${BUCKET}/`)[1].split("?")[0]) : "")
const hapusFile = (url: string) => { const j = jalurFoto(url); if (j) supabase.storage.from(BUCKET).remove([j]) }

export default function Katalog() {
  const [produk, setProduk] = useState<Produk[]>([])
  const [edit, setEdit] = useState<Produk | "baru" | null>(null)
  const [aktif, setAktif] = useState(0)
  const [err, setErr] = useState("")
  const jalur = useRef<HTMLDivElement>(null)

  const muat = useCallback(async () => {
    const { data, error } = await supabase.from("fl_produk").select("*").order("nama").order("warna_cello")
    if (error) setErr(error.message)
    setProduk((data as Produk[]) || [])
  }, [])

  useEffect(() => { muat() }, [muat])

  // Slide yang paling dekat ke tengah = slide aktif; keterangan & harga mengikuti
  function saatGeser() {
    const el = jalur.current
    if (!el) return
    const tengah = el.scrollLeft + el.clientWidth / 2
    let terbaik = 0, jarak = Infinity
    Array.from(el.children).forEach((c, i) => {
      const s = c as HTMLElement
      const d = Math.abs(s.offsetLeft + s.offsetWidth / 2 - tengah)
      if (d < jarak) { jarak = d; terbaik = i }
    })
    setAktif((a) => (a === terbaik ? a : terbaik))
  }

  function keSlide(i: number) {
    const s = jalur.current?.children[i] as HTMLElement | undefined
    if (s && jalur.current) jalur.current.scrollTo({ left: s.offsetLeft - (jalur.current.clientWidth - s.offsetWidth) / 2, behavior: "smooth" })
  }

  const p = produk[Math.min(aktif, produk.length - 1)]

  return (
    <div className="grid grid-cols-1 gap-3">
      <Button onClick={() => setEdit("baru")}><Plus /> Tambah ke katalog</Button>
      {err && <p className="text-sm text-destructive">{err}</p>}

      {produk.length === 0 ? (
        <Card><CardContent className="py-6 text-center text-sm text-muted-foreground">Katalog masih kosong. Tambahkan bunga, foto, dan harganya.</CardContent></Card>
      ) : (
        <>
          <div
            ref={jalur}
            onScroll={saatGeser}
            className="-mx-3 flex snap-x snap-mandatory gap-3 overflow-x-auto px-3 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {produk.map((x, i) => (
              <button
                key={x.id}
                type="button"
                onClick={() => (i === aktif ? setEdit(x) : keSlide(i))}
                data-slot="slide"
                data-active={i === aktif}
                className="w-[82%] max-w-sm shrink-0 snap-center rounded-2xl border bg-card p-3 text-left transition-transform duration-300"
              >
                <div className="aspect-[4/5] w-full overflow-hidden rounded-xl bg-muted">
                  {x.foto_url ? (
                    <img src={x.foto_url} alt={x.nama} loading="lazy" draggable={false} className="h-full w-full object-cover" />
                  ) : (
                    <div data-slot="slide-kosong" className="flex h-full w-full flex-col items-center justify-center gap-2 text-muted-foreground">
                      <Flower2 className="h-10 w-10" />
                      <span className="text-xs">Belum ada foto</span>
                    </div>
                  )}
                </div>
              </button>
            ))}
          </div>

          <div className="flex justify-center gap-1.5" aria-hidden>
            {produk.map((x, i) => (
              <span key={x.id} className={"h-1.5 rounded-full transition-all " + (i === aktif ? "w-5 bg-primary" : "w-1.5 bg-muted-foreground/40")} />
            ))}
          </div>

          {p && (
            <Card key={p.id}>
              <CardContent className="grid grid-cols-1 gap-2 pt-4 [animation:fade-up_.25s_ease-out]">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-lg font-semibold leading-snug">{p.nama}</div>
                    <div className="text-xs text-muted-foreground">{p.warna_cello ? `Cello ${p.warna_cello}` : "Tanpa warna cello"}</div>
                  </div>
                  <Button size="icon" variant="outline" onClick={() => setEdit(p)} aria-label="Ubah"><Pencil /></Button>
                </div>
                <div className="text-xl font-bold text-primary">{rp(p.harga)}</div>
                {p.keterangan && <p className="whitespace-pre-line text-sm text-muted-foreground">{p.keterangan}</p>}
              </CardContent>
            </Card>
          )}
        </>
      )}

      <PengaturanNota />
      <ProdukDialog item={edit} onClose={() => setEdit(null)} onSaved={muat} />
    </div>
  )
}

function ProdukDialog({ item, onClose, onSaved }: { item: Produk | "baru" | null; onClose: () => void; onSaved: () => void }) {
  const [nama, setNama] = useState("")
  const [warna, setWarna] = useState("")
  const [harga, setHarga] = useState("")
  const [ket, setKet] = useState("")
  const [foto, setFoto] = useState("")
  const [err, setErr] = useState("")
  const [busy, setBusy] = useState(false)
  const [upload, setUpload] = useState(false)
  const [tanyaHapus, setTanyaHapus] = useState(false)
  const berkas = useRef<HTMLInputElement>(null)
  const fotoAwal = item && item !== "baru" ? item.foto_url : ""

  useEffect(() => {
    setErr("")
    if (item && item !== "baru") { setNama(item.nama); setWarna(item.warna_cello); setHarga(String(item.harga)); setKet(item.keterangan || ""); setFoto(item.foto_url || "") }
    else { setNama(""); setWarna(""); setHarga(""); setKet(""); setFoto("") }
  }, [item])

  async function pilihFoto(f?: File) {
    if (!f) return
    setErr(""); setUpload(true)
    try {
      const blob = await kecilkan(f)
      const path = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`
      const { error } = await supabase.storage.from(BUCKET).upload(path, blob, { contentType: "image/jpeg", cacheControl: "31536000" })
      if (error) throw error
      const url = supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl
      if (foto && foto !== fotoAwal) hapusFile(foto) // foto sementara yang diganti lagi
      setFoto(url)
    } catch (e: any) {
      setErr("Gagal mengunggah foto: " + (e?.message || "coba lagi"))
    }
    setUpload(false)
    if (berkas.current) berkas.current.value = ""
  }

  async function simpan() {
    if (!nama.trim()) return setErr("Nama bunga wajib diisi")
    setBusy(true); setErr("")
    const body = { nama: nama.trim(), warna_cello: warna.trim(), harga: num(harga), keterangan: ket.trim(), foto_url: foto, aktif: true }
    const { error } =
      item && item !== "baru"
        ? await supabase.from("fl_produk").update(body).eq("id", item.id)
        : await supabase.from("fl_produk").insert(body)
    setBusy(false)
    if (error) return setErr(error.message)
    if (fotoAwal && fotoAwal !== foto) hapusFile(fotoAwal)
    onSaved()
    onClose()
  }

  async function hapus() {
    if (!item || item === "baru") return
    const { error } = await supabase.from("fl_produk").delete().eq("id", item.id)
    if (error) return setErr(error.message)
    if (item.foto_url) hapusFile(item.foto_url)
    onSaved()
    onClose()
  }

  async function tutup() {
    if (foto && foto !== fotoAwal) hapusFile(foto) // batal: buang foto yang terlanjur diunggah
    onClose()
  }

  return (
    <Dialog open={!!item} onOpenChange={(o) => !o && tutup()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{item === "baru" ? "Tambah ke katalog" : "Ubah katalog"}</DialogTitle>
          <DialogDescription>Satu baris = satu bunga dengan satu warna cello.</DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-1 gap-3">
          <div className="grid grid-cols-1 gap-2">
            <div className="aspect-[4/3] w-full overflow-hidden rounded-xl bg-muted">
              {foto ? <img src={foto} alt="" className="h-full w-full object-cover" /> : (
                <div className="flex h-full w-full flex-col items-center justify-center gap-1 text-muted-foreground"><Flower2 className="h-8 w-8" /><span className="text-xs">Belum ada foto</span></div>
              )}
            </div>
            <input ref={berkas} type="file" accept="image/*" className="hidden" onChange={(e) => pilihFoto(e.target.files?.[0])} />
            <div className="grid grid-cols-2 gap-2">
              <Button variant="outline" onClick={() => berkas.current?.click()} disabled={upload}><ImagePlus /> {upload ? "Mengunggah..." : foto ? "Ganti foto" : "Pilih foto"}</Button>
              <Button variant="outline" onClick={() => setFoto("")} disabled={!foto || upload}>Hapus foto</Button>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-1.5"><Label>Bunga</Label><Input value={nama} onChange={(e) => setNama(e.target.value)} placeholder="Mawar merah" /></div>
          <div className="grid grid-cols-1 gap-1.5"><Label>Warna cello</Label><Input value={warna} onChange={(e) => setWarna(e.target.value)} placeholder="Hitam" /></div>
          <div className="grid grid-cols-1 gap-1.5"><Label>Harga</Label><Input type="number" inputMode="numeric" value={harga} onChange={(e) => setHarga(e.target.value)} placeholder="150000" /></div>
          <div className="grid grid-cols-1 gap-1.5"><Label>Keterangan</Label><Textarea rows={3} value={ket} onChange={(e) => setKet(e.target.value)} placeholder="Isi buket, jenis wrapping, kartu ucapan..." /></div>
          {err && <p className="text-sm text-destructive">{err}</p>}
          <div className="grid grid-cols-2 gap-2">
            {item !== "baru" ? <Button variant="destructive" onClick={() => setTanyaHapus(true)}>Hapus</Button> : <span />}
            <Button onClick={simpan} disabled={busy || upload}>{busy ? "Menyimpan..." : "Simpan"}</Button>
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
