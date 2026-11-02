"use client"

import { useLinkStatus } from "next/link"
import { cn } from "@/lib/utils"
import { Loader2Icon } from "lucide-react"

function Spinner({ className, ...props }: React.ComponentProps<"svg">) {
  return (
    <Loader2Icon role="status" aria-label="Loading" className={cn("size-4 animate-spin", className)} {...props} />
  )
}

export { Spinner }

export function LinkSpinner() {
  const { pending } = useLinkStatus()
  return pending ? <Spinner className="absolute right-3 size-3" /> : null
}
