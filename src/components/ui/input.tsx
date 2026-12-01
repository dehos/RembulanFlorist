import * as React from "react"
import { cn } from "@/lib/utils"

const base =
  "flex w-full rounded-md border border-input bg-card px-3 text-base md:text-sm shadow-xs placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"

const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, type, ...props }, ref) => (
    <input type={type} className={cn(base, "h-10 py-2", className)} ref={ref} {...props} />
  )
)
Input.displayName = "Input"

const Textarea = React.forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(
  ({ className, ...props }, ref) => (
    <textarea className={cn(base, "min-h-16 py-2", className)} ref={ref} {...props} />
  )
)
Textarea.displayName = "Textarea"

const NativeSelect = React.forwardRef<HTMLSelectElement, React.SelectHTMLAttributes<HTMLSelectElement>>(
  ({ className, children, ...props }, ref) => (
    <select className={cn(base, "h-10 py-2", className)} ref={ref} {...props}>
      {children}
    </select>
  )
)
NativeSelect.displayName = "NativeSelect"

export { Input, Textarea, NativeSelect }
