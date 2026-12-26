import { useState } from "react"
import { BarChart3, Eye, FilePlus2, FileText, ListChecks, MoreHorizontal, Pencil, Search, Users } from "lucide-react"
import { Link } from "react-router"

import { EmptyState } from "@/components/common/EmptyState"
import { ErrorState } from "@/components/common/ErrorState"
import { PageHeader } from "@/components/common/PageHeader"
import { ListSkeleton } from "@/components/common/Skeletons"
import { StatusBadge } from "@/components/common/StatusBadge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useMyExams } from "@/hooks/queries/useExaminer"
import { isExamEditable } from "@/lib/exams"
import { formatDateTime, formatDuration } from "@/lib/format"
import type { ExamStatus } from "@/types"

type Filter = "all" | Exclude<ExamStatus, "published">

const FILTERS: { value: Filter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "draft", label: "Drafts" },
  { value: "scheduled", label: "Scheduled" },
  { value: "live", label: "Live" },
  { value: "completed", label: "Completed" },
]

export function ManageExamsPage() {
  const { data: exams, isPending, isError, refetch } = useMyExams()
  const [filter, setFilter] = useState<Filter>("all")
  const [search, setSearch] = useState("")

  const term = search.trim().toLowerCase()
  const visible = (exams ?? []).filter(
    (exam) =>
      (filter === "all" || exam.status === filter) &&
      (term === "" ||
        exam.title.toLowerCase().includes(term) ||
        exam.courseCode.toLowerCase().includes(term) ||
        exam.code?.toLowerCase().includes(term)),
  )
  const countOf = (value: Filter) => (exams ?? []).filter((e) => value === "all" || e.status === value).length

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Manage examinations"
        description="Create, edit, schedule and publish your examinations."
        actions={
          <Button asChild>
            <Link to="/examiner/exams/new">
              <FilePlus2 /> Create examination
            </Link>
          </Button>
        }
      />

      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        {/* The wrapper scrolls sideways on small phones instead of squashing the tabs */}
        <div className="-mx-1 overflow-x-auto px-1">
          <Tabs value={filter} onValueChange={(value) => setFilter(value as Filter)}>
            <TabsList>
              {FILTERS.map((f) => (
                <TabsTrigger key={f.value} value={f.value}>
                  {f.label}
                  {exams && <span className="text-xs text-muted-foreground tabular-nums">{countOf(f.value)}</span>}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </div>
        <div className="relative md:w-72">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search title, course or Exam ID"
            className="pl-8"
            aria-label="Search examinations"
          />
        </div>
      </div>

      <Card>
        <CardContent>
          {isPending ? (
            <ListSkeleton rows={6} />
          ) : isError ? (
            <ErrorState onRetry={() => refetch()} />
          ) : exams.length === 0 ? (
            <EmptyState
              icon={FileText}
              title="No examinations yet"
              description="Create your first examination to get started."
              action={
                <Button asChild size="sm">
                  <Link to="/examiner/exams/new">Create examination</Link>
                </Button>
              }
            />
          ) : visible.length === 0 ? (
            <EmptyState icon={Search} title="No matching examinations" description="Try another filter or search." />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Examination</TableHead>
                  <TableHead className="hidden sm:table-cell">Status</TableHead>
                  <TableHead className="hidden md:table-cell">Schedule</TableHead>
                  <TableHead className="hidden text-right lg:table-cell">Questions</TableHead>
                  <TableHead className="hidden text-right lg:table-cell">Students</TableHead>
                  <TableHead className="text-right">
                    <span className="sr-only">Actions</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {visible.map((exam) => (
                  <TableRow key={exam.id}>
                    <TableCell>
                      <Link to={`/examiner/exams/${exam.id}`} className="font-medium hover:text-primary">
                        {exam.title}
                      </Link>
                      <p className="text-xs text-muted-foreground">
                        {exam.courseCode} · {formatDuration(exam.durationMinutes)}
                        {exam.code && <span className="font-mono"> · {exam.code}</span>}
                      </p>
                      {/* Phones: the hidden columns' details, under the title */}
                      <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground md:hidden">
                        <span className="sm:hidden">
                          <StatusBadge status={exam.status} />
                        </span>
                        {exam.startTime ? formatDateTime(exam.startTime) : "Not scheduled"}
                      </div>
                    </TableCell>
                    <TableCell className="hidden sm:table-cell">
                      <StatusBadge status={exam.status} />
                    </TableCell>
                    <TableCell className="hidden text-muted-foreground md:table-cell">
                      {exam.startTime ? formatDateTime(exam.startTime) : "Not scheduled"}
                    </TableCell>
                    <TableCell className="hidden text-right tabular-nums lg:table-cell">{exam.questions.length}</TableCell>
                    <TableCell className="hidden text-right tabular-nums lg:table-cell">
                      {exam.approvedStudentCount}
                      {exam.pendingRequestCount > 0 && (
                        <span className="ml-1 text-xs text-warning">+{exam.pendingRequestCount} waiting</span>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${exam.title}`}>
                            <MoreHorizontal />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem asChild>
                            <Link to={`/examiner/exams/${exam.id}`}>
                              <Eye /> View details
                            </Link>
                          </DropdownMenuItem>
                          {isExamEditable(exam) && (
                            <DropdownMenuItem asChild>
                              <Link to={`/examiner/exams/${exam.id}/edit`}>
                                <Pencil /> Edit details
                              </Link>
                            </DropdownMenuItem>
                          )}
                          <DropdownMenuItem asChild>
                            <Link to={`/examiner/exams/${exam.id}/questions`}>
                              <ListChecks /> {isExamEditable(exam) ? "Manage questions" : "View questions"}
                            </Link>
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem asChild>
                            <Link to={`/examiner/attempts?exam=${exam.id}`}>
                              <Users /> Student attempts
                            </Link>
                          </DropdownMenuItem>
                          <DropdownMenuItem asChild>
                            <Link to={`/examiner/results?exam=${exam.id}`}>
                              <BarChart3 /> Results
                            </Link>
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
