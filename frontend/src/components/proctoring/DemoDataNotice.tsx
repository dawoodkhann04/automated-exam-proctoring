import { FlaskConical } from "lucide-react"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"

/**
 * Explains which monitoring data is real and which is sample data,
 * so nobody mistakes the demo events for real computer-vision results.
 */
export function DemoDataNotice() {
  return (
    <Alert className="border-info/30 bg-info/5">
      <FlaskConical className="text-info" />
      <AlertTitle>Events marked DEMO are sample data</AlertTitle>
      <AlertDescription>
        Real face, object, gaze and audio events will come from the computer-vision service in Iteration 2. Tab-switch,
        full-screen and camera events from real exam attempts are recorded by the student&apos;s browser and have no
        DEMO label.
      </AlertDescription>
    </Alert>
  )
}
