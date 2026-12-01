import { createClient } from "@supabase/supabase-js"

// Kunci "publishable" memang aman ada di sisi klien; akses data dijaga RLS (hanya admin di tabel fl_admins).
export const supabase = createClient(
  "https://lebwxqkbpjqqszzvmnas.supabase.co",
  "sb_publishable_-ZI4t9ZuLF9LuIee8W_7Fg_EUrgXFat"
)
