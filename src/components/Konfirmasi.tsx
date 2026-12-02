import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"

/** Dialog konfirmasi bertema (pengganti confirm() bawaan browser) */
export default function Konfirmasi({
  open,
  judul,
  deskripsi,
  tombol = "Hapus",
  busy = false,
  onOk,
  onClose,
}: {
  open: boolean
  judul: string
  deskripsi?: string
  tombol?: string
  busy?: boolean
  onOk: () => void
  onClose: () => void
}) {
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>{judul}</DialogTitle>
          {deskripsi && <DialogDescription>{deskripsi}</DialogDescription>}
        </DialogHeader>
        <div className="grid grid-cols-2 gap-2">
          <Button variant="outline" onClick={onClose}>Batal</Button>
          <Button variant="destructive" onClick={onOk} disabled={busy}>{tombol}</Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
