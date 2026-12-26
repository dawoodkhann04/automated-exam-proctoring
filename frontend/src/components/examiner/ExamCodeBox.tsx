import { Copy, KeyRound } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"

/** Shows the Exam ID students use to join, with a Copy button. */
export function ExamCodeBox({ code }: { code: string }) {
  async function copy() {
    try {
      await navigator.clipboard.writeText(code)
      toast.success("Exam ID copied", { description: "Share it with your students." })
    } catch {
      toast.error("Couldn't copy automatically. Select the ID and copy it manually.")
    }
  }

  return (
    <div className="flex items-center gap-3 rounded-lg border bg-secondary/50 p-3">
      <KeyRound className="size-4 shrink-0 text-primary" />
      <div className="min-w-0 flex-1">
        <p className="text-xs text-muted-foreground">Exam ID</p>
        <p className="font-mono text-base font-semibold tracking-wider select-all">{code}</p>
      </div>
      <Button variant="outline" size="sm" onClick={copy}>
        <Copy /> Copy
      </Button>
    </div>
  )
}
