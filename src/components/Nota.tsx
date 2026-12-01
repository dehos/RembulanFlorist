import { useEffect, useState } from "react"
import { MessageCircle, Printer } from "lucide-react"
import { supabase } from "@/lib/supabase"
import { nomorWa, rp, tglId } from "@/lib/utils"
import { statusBayar, type Customer, type Payment, type SaleItem, type SaleRingkas } from "@/lib/types"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"

const STATUS_LABEL = { lunas: "LUNAS", dp: "BELUM LUNAS", belum: "BELUM BAYAR" } as const

type Detail = { sale: SaleRingkas; cust: Customer | null; items: SaleItem[]; pays: Payment[] }

export async function muatDetail(saleId: number): Promise<Detail | null> {
  const { data: sale } = await supabase.from("fl_sales_ringkas").select("*").eq("id", saleId).maybeSingle()
  if (!sale) return null
  const [c, i, p] = await Promise.all([
    sale.customer_id ? supabase.from("fl_customers").select("*").eq("id", sale.customer_id).maybeSingle() : Promise.resolve({ data: null }),
    supabase.from("fl_sale_items").select("*").eq("sale_id", saleId).order("id"),
    supabase.from("fl_payments").select("*").eq("sale_id", saleId).order("id"),
  ])
  return { sale: sale as SaleRingkas, cust: (c.data as Customer) || null, items: (i.data as SaleItem[]) || [], pays: (p.data as Payment[]) || [] }
}

export function teksWa(d: Detail) {
  const { sale, cust, items, pays } = d
  const baris = [
    `*Nota ${sale.no_nota}*`,
    `Tanggal: ${tglId(sale.tanggal)}`,
    cust ? `Customer: ${cust.nama}` : "",
    "",
    ...items.map((i) => `- ${i.nama} x${i.qty} = ${rp(i.qty * i.harga)}`),
    sale.ongkir > 0 ? `- Ongkir = ${rp(sale.ongkir)}` : "",
    "",
    `*Total: ${rp(sale.total)}*`,
    `Dibayar: ${rp(sale.dibayar)}`,
    sale.sisa > 0 ? `Sisa: ${rp(sale.sisa)}` : "Status: LUNAS",
    sale.metode === "kirim"
      ? `Dikirim ${tglId(sale.tgl_kirim)}${sale.alamat_kirim ? " ke " + sale.alamat_kirim : ""}`
      : `Diambil ${sale.tgl_kirim ? tglId(sale.tgl_kirim) : "di toko"}`,
    pays.length ? "" : "",
    "Terima kasih 🌸",
  ]
  return baris.filter((x, idx, arr) => !(x === "" && arr[idx - 1] === "")).join("\n")
}

export default function NotaDialog({ saleId, onClose }: { saleId: number | null; onClose: () => void }) {
  const [d, setD] = useState<Detail | null>(null)

  useEffect(() => {
    setD(null)
    if (saleId) muatDetail(saleId).then(setD)
  }, [saleId])

  function kirimWa() {
    if (!d) return
    const no = nomorWa(d.cust?.hp)
    const url = `https://wa.me/${no}?text=${encodeURIComponent(teksWa(d))}`
    window.open(url, "_blank")
  }

  return (
    <Dialog open={!!saleId} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="print-area">
        <DialogHeader>
          <DialogTitle>Nota</DialogTitle>
          <DialogDescription className="no-print">Cetak atau bagikan ke customer</DialogDescription>
        </DialogHeader>
        {!d ? (
          <p className="py-6 text-center text-sm text-muted-foreground">Memuat...</p>
        ) : (
          <div className="grid grid-cols-1 gap-3 text-sm">
            <div className="text-center">
              <div className="text-lg font-bold">🌸 Florist</div>
              <div className="text-xs text-muted-foreground">{d.sale.no_nota} · {tglId(d.sale.tanggal)}</div>
            </div>
            {d.cust && (
              <div>
                <div className="font-medium">{d.cust.nama}</div>
                {d.cust.hp && <div className="text-xs text-muted-foreground">{d.cust.hp}</div>}
              </div>
            )}
            <div className="grid grid-cols-1 gap-1 border-y py-2">
              {d.items.map((i) => (
                <div key={i.id} className="flex justify-between gap-2">
                  <span>{i.nama} × {i.qty}</span>
                  <span>{rp(i.qty * i.harga)}</span>
                </div>
              ))}
              {d.sale.ongkir > 0 && (
                <div className="flex justify-between"><span>Ongkir</span><span>{rp(d.sale.ongkir)}</span></div>
              )}
            </div>
            <div className="grid grid-cols-1 gap-1">
              <div className="flex justify-between text-base font-bold"><span>Total</span><span>{rp(d.sale.total)}</span></div>
              <div className="flex justify-between"><span>Dibayar</span><span>{rp(d.sale.dibayar)}</span></div>
              {d.sale.sisa > 0 && <div className="flex justify-between font-semibold"><span>Sisa</span><span>{rp(d.sale.sisa)}</span></div>}
              <div className="mt-1 text-center">
                <Badge variant={statusBayar(d.sale) === "lunas" ? "success" : "warning"}>{STATUS_LABEL[statusBayar(d.sale)]}</Badge>
              </div>
            </div>
            <div className="text-xs text-muted-foreground">
              {d.sale.metode === "kirim"
                ? `Dikirim ${tglId(d.sale.tgl_kirim)}${d.sale.alamat_kirim ? " ke " + d.sale.alamat_kirim : ""}`
                : `Diambil ${d.sale.tgl_kirim ? tglId(d.sale.tgl_kirim) : "di toko"}`}
              {d.sale.catatan && <div>Catatan: {d.sale.catatan}</div>}
            </div>
            <p className="text-center text-xs">Terima kasih 🌸</p>
            <div className="no-print grid grid-cols-2 gap-2">
              <Button variant="outline" onClick={() => window.print()}><Printer /> Cetak</Button>
              <Button onClick={kirimWa}><MessageCircle /> WhatsApp</Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
