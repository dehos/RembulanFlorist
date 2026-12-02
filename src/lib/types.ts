export type Produk = { id: number; nama: string; warna_cello: string; harga: number; aktif: boolean; foto_url: string; keterangan: string }
export type Pengaturan = { alamat: string; telepon: string; penutup: string }
export type Customer = { id: number; nama: string; hp: string; alamat: string }
export type SaleRingkas = {
  id: number
  no_nota: string
  tanggal: string
  customer_id: number | null
  metode: "ambil" | "kirim"
  tgl_kirim: string | null
  alamat_kirim: string
  ongkir: number
  total: number
  catatan: string
  dibayar: number
  sisa: number
}
export type SaleItem = { id: number; sale_id: number; produk_id: number | null; nama: string; qty: number; harga: number }
export type Payment = { id: number; sale_id: number; tanggal: string; jumlah: number; metode: string; jenis: string }

export const statusBayar = (s: { total: number; dibayar: number }) =>
  Number(s.dibayar) >= Number(s.total) ? "lunas" : Number(s.dibayar) > 0 ? "dp" : "belum"

// Nama yang dicetak di nota: "Mawar merah - cello hitam"
export const labelProduk = (p: { nama: string; warna_cello?: string | null }) =>
  p.warna_cello ? `${p.nama} - cello ${p.warna_cello}` : p.nama
