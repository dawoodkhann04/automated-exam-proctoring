import { useState } from "react"
import {
  AlertTriangle,
  BookOpen,
  CalendarDays,
  ClipboardList,
  Info,
  Plus,
  ShieldAlert,
  Trophy,
} from "lucide-react"
import { toast } from "sonner"

import { EmptyState } from "@/components/common/EmptyState"
import { PageHeader } from "@/components/common/PageHeader"
import { StatCard } from "@/components/common/StatCard"
import { StatusBadge } from "@/components/common/StatusBadge"
import { AppShell } from "@/components/layout/AppShell"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Progress } from "@/components/ui/progress"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import { mockExaminer, mockStudent } from "@/mocks/users"
import type { StatusValue } from "@/types"

/**
 * TEMPORARY page (Stage 1 only).
 *
 * Shows every colour and reusable component in one place so we can check
 * the design before building real screens. It will be removed once the
 * real pages and routing exist.
 */

const COLOR_TOKENS = [
  { name: "primary", className: "bg-primary" },
  { name: "secondary", className: "bg-secondary" },
  { name: "background", className: "bg-background" },
  { name: "card", className: "bg-card" },
  { name: "muted", className: "bg-muted" },
  { name: "border", className: "bg-border" },
  { name: "success", className: "bg-success" },
  { name: "warning", className: "bg-warning" },
  { name: "destructive", className: "bg-destructive" },
]

const STATUS_GROUPS: { title: string; values: StatusValue[] }[] = [
  { title: "Exam status", values: ["draft", "scheduled", "published", "live", "completed"] },
  { title: "Attempt status", values: ["not_started", "in_progress", "submitted", "auto_submitted"] },
  { title: "Event severity", values: ["low", "medium", "high"] },
  { title: "Review status", values: ["pending", "confirmed", "dismissed"] },
]

const SAMPLE_EXAMS = [
  { title: "Data Structures — Midterm", course: "CS-201", date: "12 Jan 2027, 10:00", status: "published" },
  { title: "Operating Systems — Quiz 3", course: "CS-305", date: "Today, 14:00", status: "live" },
  { title: "Database Systems — Final", course: "CS-310", date: "Not scheduled", status: "draft" },
] as const

export function DesignSystemPage() {
  // Switch the preview between the student and examiner sidebar.
  const [role, setRole] = useState<"student" | "examiner">("examiner")
  const user = role === "student" ? mockStudent : mockExaminer

  return (
    <AppShell user={user}>
      <div className="flex flex-col gap-8">
        <PageHeader
          title="Design system"
          description="Stage 1 preview: colours, typography and reusable components shared by every screen."
          actions={
            <>
              <Button variant="outline" onClick={() => setRole(role === "student" ? "examiner" : "student")}>
                View as {role === "student" ? "examiner" : "student"}
              </Button>
              <Button onClick={() => toast.success("Examination saved", { description: "This is a toast notification." })}>
                <Plus /> Show toast
              </Button>
            </>
          }
        />

        {/* Stat cards */}
        <section className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
          <StatCard label="Available exams" value={4} icon={BookOpen} hint="2 closing this week" />
          <StatCard label="Upcoming exams" value={3} icon={CalendarDays} hint="Next: 12 Jan" />
          <StatCard label="Average score" value="78%" icon={Trophy} hint="Across 6 exams" />
          <StatCard label="Flagged events" value={7} icon={ShieldAlert} hint="3 pending review" />
        </section>

        <div className="grid gap-6 lg:grid-cols-2">
          {/* Colours */}
          <Card>
            <CardHeader>
              <CardTitle>Colour palette</CardTitle>
              <CardDescription>Defined once in src/index.css as design tokens.</CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-3 gap-3">
              {COLOR_TOKENS.map((token) => (
                <div key={token.name} className="space-y-1.5">
                  <div className={`h-12 rounded-lg border ${token.className}`} />
                  <p className="text-xs text-muted-foreground">{token.name}</p>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Typography */}
          <Card>
            <CardHeader>
              <CardTitle>Typography</CardTitle>
              <CardDescription>Inter, one font family for the whole app.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-2xl font-semibold tracking-tight">Page title — 24px semibold</p>
              <p className="text-lg font-semibold">Section heading — 18px semibold</p>
              <p className="text-base font-medium">Card title — 16px medium</p>
              <p className="text-sm">Body text — 14px regular, used for most content.</p>
              <p className="text-sm text-muted-foreground">Secondary text — 14px muted, for descriptions.</p>
              <p className="text-xs text-muted-foreground">Caption — 12px, for timestamps and hints.</p>
            </CardContent>
          </Card>

          {/* Buttons */}
          <Card>
            <CardHeader>
              <CardTitle>Buttons</CardTitle>
              <CardDescription>Primary for the main action on a page; outline/ghost for the rest.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-2">
              <Button>Primary</Button>
              <Button variant="secondary">Secondary</Button>
              <Button variant="outline">Outline</Button>
              <Button variant="ghost">Ghost</Button>
              <Button variant="destructive">Delete</Button>
              <Button variant="link">Link</Button>
              <Button size="sm">Small</Button>
              <Button size="lg">Large</Button>
              <Button disabled>Disabled</Button>
            </CardContent>
          </Card>

          {/* Status badges */}
          <Card>
            <CardHeader>
              <CardTitle>Status badges</CardTitle>
              <CardDescription>&lt;StatusBadge status="…" /&gt; keeps every status consistent.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {STATUS_GROUPS.map((group) => (
                <div key={group.title} className="flex flex-wrap items-center gap-2">
                  <span className="w-28 text-xs text-muted-foreground">{group.title}</span>
                  {group.values.map((value) => (
                    <StatusBadge key={value} status={value} />
                  ))}
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Form controls */}
          <Card>
            <CardHeader>
              <CardTitle>Form controls</CardTitle>
              <CardDescription>Used on login, exam setup and question forms.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="demo-title">Examination title</Label>
                <Input id="demo-title" placeholder="e.g. Data Structures — Midterm" />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label>Duration</Label>
                  <Select defaultValue="60">
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="30">30 minutes</SelectItem>
                      <SelectItem value="60">60 minutes</SelectItem>
                      <SelectItem value="90">90 minutes</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="demo-marks">Total marks</Label>
                  <Input id="demo-marks" type="number" defaultValue={50} />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="demo-instructions">Instructions</Label>
                <Textarea id="demo-instructions" placeholder="Rules students must read before starting…" />
              </div>
              <div className="flex flex-wrap items-center gap-6">
                <div className="flex items-center gap-2">
                  <Checkbox id="demo-shuffle" defaultChecked />
                  <Label htmlFor="demo-shuffle">Shuffle questions</Label>
                </div>
                <div className="flex items-center gap-2">
                  <Switch id="demo-webcam" defaultChecked />
                  <Label htmlFor="demo-webcam">Require webcam</Label>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* MCQ preview + progress */}
          <Card>
            <CardHeader>
              <CardTitle>Multiple-choice question</CardTitle>
              <CardDescription>Preview of the answer style for the exam interface.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>Question 4 of 20</span>
                  <span>20%</span>
                </div>
                <Progress value={20} />
              </div>
              <p className="font-medium">Which data structure uses FIFO (first in, first out) ordering?</p>
              <RadioGroup defaultValue="queue" className="gap-2">
                {["Stack", "Queue", "Binary tree", "Hash table"].map((option) => (
                  <Label
                    key={option}
                    htmlFor={`opt-${option}`}
                    className="flex cursor-pointer items-center gap-3 rounded-lg border bg-card px-3 py-2.5 font-normal has-data-[state=checked]:border-primary has-data-[state=checked]:bg-secondary"
                  >
                    <RadioGroupItem id={`opt-${option}`} value={option.toLowerCase()} />
                    {option}
                  </Label>
                ))}
              </RadioGroup>
            </CardContent>
          </Card>
        </div>

        {/* Table */}
        <Card>
          <CardHeader>
            <CardTitle>Data table</CardTitle>
            <CardDescription>Used for exam lists, attempts and monitoring events.</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Examination</TableHead>
                  <TableHead>Course</TableHead>
                  <TableHead>Schedule</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {SAMPLE_EXAMS.map((exam) => (
                  <TableRow key={exam.title}>
                    <TableCell className="font-medium">{exam.title}</TableCell>
                    <TableCell className="text-muted-foreground">{exam.course}</TableCell>
                    <TableCell className="text-muted-foreground">{exam.date}</TableCell>
                    <TableCell>
                      <StatusBadge status={exam.status} />
                    </TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="sm">
                        View
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <div className="grid gap-6 lg:grid-cols-2">
          {/* Alerts, tabs, dialog */}
          <Card>
            <CardHeader>
              <CardTitle>Alerts, tabs &amp; dialogs</CardTitle>
              <CardDescription>Feedback messages and confirmation prompts.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Alert>
                <Info />
                <AlertTitle>Webcam access required</AlertTitle>
                <AlertDescription>Allow camera access in your browser before starting the exam.</AlertDescription>
              </Alert>
              <Alert variant="destructive">
                <AlertTriangle />
                <AlertTitle>Connection lost</AlertTitle>
                <AlertDescription>Your answers are saved. Reconnecting…</AlertDescription>
              </Alert>
              <Tabs defaultValue="all">
                <TabsList>
                  <TabsTrigger value="all">All</TabsTrigger>
                  <TabsTrigger value="pending">Pending</TabsTrigger>
                  <TabsTrigger value="reviewed">Reviewed</TabsTrigger>
                </TabsList>
                <TabsContent value="all" className="pt-2 text-sm text-muted-foreground">
                  Tabs filter lists such as monitoring events.
                </TabsContent>
                <TabsContent value="pending" className="pt-2 text-sm text-muted-foreground">
                  3 events waiting for review.
                </TabsContent>
                <TabsContent value="reviewed" className="pt-2 text-sm text-muted-foreground">
                  4 events reviewed.
                </TabsContent>
              </Tabs>
              <Dialog>
                <DialogTrigger asChild>
                  <Button variant="outline">Open submit dialog</Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Submit examination?</DialogTitle>
                    <DialogDescription>
                      You have answered 18 of 20 questions. You cannot change your answers after submitting.
                    </DialogDescription>
                  </DialogHeader>
                  <DialogFooter>
                    <Button variant="outline">Keep working</Button>
                    <Button>Submit</Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </CardContent>
          </Card>

          {/* Empty state */}
          <div className="flex flex-col gap-3">
            <EmptyState
              icon={ClipboardList}
              title="No examinations yet"
              description="Create your first examination to add questions and schedule it for students."
              action={
                <Button size="sm">
                  <Plus /> Create examination
                </Button>
              }
            />
          </div>
        </div>
      </div>
    </AppShell>
  )
}
