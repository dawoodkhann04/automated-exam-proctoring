import { useEffect, useRef, useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { AlertTriangle, ChevronLeft, ChevronRight, ListOrdered, Loader2, Maximize, Send } from "lucide-react"
import { Link, useNavigate, useParams } from "react-router"
import { toast } from "sonner"

import { AutoSaveIndicator } from "@/components/exam/AutoSaveIndicator"
import { CountdownTimer } from "@/components/exam/CountdownTimer"
import { MobileMonitoringStrip } from "@/components/exam/MobileMonitoringStrip"
import { MonitoringPanel } from "@/components/exam/MonitoringPanel"
import { QuestionCard } from "@/components/exam/QuestionCard"
import { QuestionPalette } from "@/components/exam/QuestionPalette"
import { SubmitExamDialog } from "@/components/exam/SubmitExamDialog"
import { Logo } from "@/components/common/Logo"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { useExamAttempt } from "@/hooks/exam/useExamAttempt"
import { useProctoring } from "@/hooks/exam/useProctoring"
import { useCountdown } from "@/hooks/useCountdown"
import { examService } from "@/services/examService"
import type { ExamSession } from "@/types"

/**
 * /student/exams/:examId/take
 *
 * Step 1 (this component): start or resume the attempt on the "server".
 * Step 2 (<ExamRunner>): run the exam once the questions have arrived.
 * Splitting it this way means ExamRunner always has real data to start from.
 */
export function ExamTakingPage() {
  const { examId = "" } = useParams()

  const session = useQuery({
    // Deliberately NOT under the "student" key: after submitting we refresh all
    // "student" data, and that must not try to restart this exam.
    queryKey: ["exam-session", examId],
    queryFn: () => examService.startAttempt(examId),
    staleTime: Infinity, // never refetch in the background during an exam
    gcTime: 0, // forget it as soon as the page closes
    retry: false,
    refetchOnWindowFocus: false,
  })

  if (session.isPending) {
    return (
      <div className="flex min-h-svh flex-col items-center justify-center gap-3 text-muted-foreground">
        <Loader2 className="size-6 animate-spin text-primary" />
        <p className="text-sm">Preparing your examination…</p>
      </div>
    )
  }

  if (session.isError) {
    return (
      <div className="flex min-h-svh items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardContent className="flex flex-col items-center gap-4 text-center">
            <div className="flex size-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
              <AlertTriangle className="size-5" />
            </div>
            <div className="space-y-1">
              <h1 className="text-lg font-semibold">Can&apos;t open this examination</h1>
              <p className="text-sm text-muted-foreground">{session.error.message}</p>
            </div>
            <Button asChild variant="outline">
              <Link to="/student">Back to dashboard</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  return <ExamRunner session={session.data} />
}

function ExamRunner({ session }: { session: ExamSession }) {
  const navigate = useNavigate()
  const exam = useExamAttempt(session)
  const proctoring = useProctoring(session.attemptId, session.proctoring)
  const secondsLeft = useCountdown(session.endsAt)

  const [currentIndex, setCurrentIndex] = useState(0)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [paletteOpen, setPaletteOpen] = useState(false)
  const finished = useRef(false)

  const question = session.questions[currentIndex]
  const total = session.questions.length
  const isLast = currentIndex === total - 1

  /** Submit, then go to the confirmation page. */
  async function finish(auto: boolean) {
    const attempt = await exam.submit(auto)
    if (attempt) {
      finished.current = true
      navigate(`/student/attempts/${attempt.id}/submitted`, { replace: true })
    } else if (auto) {
      toast.error("Automatic submission failed", { description: "Please press Submit to try again." })
    }
  }

  // Warn the student as time runs low, then submit automatically at 0.
  const warned = useRef({ five: false, one: false, auto: false })
  useEffect(() => {
    if (secondsLeft <= 300 && secondsLeft > 60 && !warned.current.five) {
      warned.current.five = true
      toast.warning("5 minutes remaining", { description: "Your exam will be submitted automatically when time runs out." })
    }
    if (secondsLeft <= 60 && secondsLeft > 0 && !warned.current.one) {
      warned.current.one = true
      toast.warning("1 minute remaining")
    }
    if (secondsLeft === 0 && !warned.current.auto) {
      warned.current.auto = true
      setConfirmOpen(false)
      toast.info("Time is up", { description: "Submitting your answers…" })
      void finish(true)
    }
    // `finish` is recreated every render; we only want to react to the clock.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [secondsLeft])

  // Ask before closing/reloading the tab during the exam (the browser shows its own message).
  useEffect(() => {
    function onBeforeUnload(event: BeforeUnloadEvent) {
      if (finished.current) return
      event.preventDefault()
    }
    window.addEventListener("beforeunload", onBeforeUnload)
    return () => window.removeEventListener("beforeunload", onBeforeUnload)
  }, [])

  function jumpTo(index: number) {
    setCurrentIndex(index)
    setPaletteOpen(false)
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  const palette = (
    <QuestionPalette
      questions={session.questions}
      answers={exam.answers}
      flagged={exam.flagged}
      currentIndex={currentIndex}
      onJump={jumpTo}
    />
  )

  return (
    <div className="min-h-svh bg-background">
      {/* ---------- Header: title, timer, save status, submit ---------- */}
      <header className="sticky top-0 z-20 border-b bg-card/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:px-6">
          <Logo className="hidden shrink-0 xl:flex" />
          <div className="min-w-0 flex-1 xl:border-l xl:pl-4">
            <p className="truncate text-sm font-semibold sm:text-base">{session.examTitle}</p>
            <div className="hidden sm:block">
              <AutoSaveIndicator status={exam.saveStatus} lastSavedAt={exam.lastSavedAt} onRetry={exam.retryFailedSaves} />
            </div>
          </div>
          <CountdownTimer secondsLeft={secondsLeft} />
          <Button
            variant="outline"
            size="icon"
            className="lg:hidden"
            onClick={() => setPaletteOpen(true)}
            aria-label="Show all questions"
          >
            <ListOrdered />
          </Button>
          <Button onClick={() => setConfirmOpen(true)} disabled={exam.isSubmitting}>
            <Send /> <span className="hidden sm:inline">Submit</span>
          </Button>
        </div>
      </header>

      {/* ---------- Body: question + sidebar ---------- */}
      <main className="mx-auto grid max-w-7xl gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[1fr_320px] lg:py-8">
        <div className="flex min-w-0 flex-col gap-4">
          {/* Save status on small screens (in the header on larger ones) */}
          <div className="sm:hidden">
            <AutoSaveIndicator status={exam.saveStatus} lastSavedAt={exam.lastSavedAt} onRetry={exam.retryFailedSaves} />
          </div>

          <MobileMonitoringStrip
            settings={session.proctoring}
            cameraStatus={proctoring.cameraStatus}
            attachVideo={proctoring.attachVideo}
            onRetryCamera={proctoring.retryCamera}
            eventCount={proctoring.eventCount}
          />

          {/* fullscreenEnabled is false where pages can't go full screen (e.g. iPhone Safari). */}
          {session.proctoring.fullScreenRequired && document.fullscreenEnabled && !proctoring.isFullscreen && (
            <Alert className="border-warning/40 bg-warning/5">
              <Maximize className="text-warning" />
              <AlertTitle>This examination must be taken in full screen</AlertTitle>
              <AlertDescription>
                <p>Leaving full screen is recorded for your examiner.</p>
                <Button size="sm" className="mt-2" onClick={proctoring.enterFullscreen}>
                  <Maximize /> Enter full screen
                </Button>
              </AlertDescription>
            </Alert>
          )}

          <QuestionCard
            key={question.id}
            question={question}
            totalQuestions={total}
            selectedOptionId={exam.answers[question.id]}
            flagged={exam.flagged.has(question.id)}
            onSelect={(optionId) => exam.selectAnswer(question.id, optionId)}
            onClear={() => exam.selectAnswer(question.id, null)}
            onToggleFlag={() => exam.toggleFlag(question.id)}
          />

          <div className="flex items-center justify-between gap-3">
            <Button variant="outline" onClick={() => jumpTo(currentIndex - 1)} disabled={currentIndex === 0}>
              <ChevronLeft /> Previous
            </Button>
            <span className="text-sm text-muted-foreground tabular-nums">
              {currentIndex + 1} / {total}
            </span>
            {isLast ? (
              <Button onClick={() => setConfirmOpen(true)}>
                Review &amp; submit <Send />
              </Button>
            ) : (
              <Button onClick={() => jumpTo(currentIndex + 1)}>
                Next <ChevronRight />
              </Button>
            )}
          </div>
        </div>

        {/* Sidebar (desktop only; on mobile the palette opens in a sheet) */}
        <aside className="hidden flex-col gap-6 lg:flex">
          <Card>
            <CardContent>{palette}</CardContent>
          </Card>
          <Card>
            <CardContent>
              <MonitoringPanel
                settings={session.proctoring}
                cameraStatus={proctoring.cameraStatus}
                attachVideo={proctoring.attachVideo}
                onRetryCamera={proctoring.retryCamera}
                eventCount={proctoring.eventCount}
              />
            </CardContent>
          </Card>
        </aside>
      </main>

      <Sheet open={paletteOpen} onOpenChange={setPaletteOpen}>
        <SheetContent side="right" className="w-80">
          <SheetHeader>
            <SheetTitle>Questions</SheetTitle>
            <SheetDescription>Jump to any question.</SheetDescription>
          </SheetHeader>
          <div className="px-4 pb-4">{palette}</div>
        </SheetContent>
      </Sheet>

      <SubmitExamDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        answeredCount={exam.answeredCount}
        totalQuestions={total}
        flaggedCount={exam.flagged.size}
        isSubmitting={exam.isSubmitting}
        error={exam.submitError}
        onConfirm={() => void finish(false)}
      />
    </div>
  )
}
