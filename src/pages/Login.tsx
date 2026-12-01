import { useState } from "react"
import { Flower2 } from "lucide-react"
import { supabase } from "@/lib/supabase"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

export default function Login() {
  const [email, setEmail] = useState("")
  const [pass, setPass] = useState("")
  const [err, setErr] = useState("")
  const [busy, setBusy] = useState(false)

  async function masuk(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    setErr("")
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password: pass })
    if (error) setErr("Login gagal: " + error.message)
    setBusy(false)
  }

  return (
    <div className="mx-auto flex min-h-screen max-w-sm flex-col justify-center p-4">
      <div className="mb-6 flex flex-col items-center gap-2 text-primary">
        <Flower2 className="h-12 w-12" />
        <h1 className="text-2xl font-bold">Penjualan Florist</h1>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Login Admin</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={masuk} className="grid grid-cols-1 gap-3">
            <div className="grid grid-cols-1 gap-1.5">
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </div>
            <div className="grid grid-cols-1 gap-1.5">
              <Label htmlFor="pass">Password</Label>
              <Input id="pass" type="password" autoComplete="current-password" value={pass} onChange={(e) => setPass(e.target.value)} required />
            </div>
            {err && <p className="text-sm text-destructive">{err}</p>}
            <Button type="submit" disabled={busy}>
              {busy ? "Masuk..." : "Masuk"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
