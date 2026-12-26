import { useState } from "react"
import { History, Search } from "lucide-react"
import { Link } from "react-router"

import { EmptyState } from "@/components/common/EmptyState"
import { ErrorState } from "@/components/common/ErrorState"
import { PageHeader } from "@/components/common/PageHeader"
import { ListSkeleton } from "@/components/common/Skeletons"
import { StatusBadge } from "@/components/common/StatusBadge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useAttempts } from "@/hooks/queries/useStudentExams"
import { formatDateTime, formatDuration } from "@/lib/format"
import { getOutcome } from "@/lib/results"
import type { AttemptStatus } from "@/types"

type Filter = "all" | Extract<AttemptStatus, "submitted" | "auto_submitted">

export function ExamHistoryPage() {
  const { data: attempts, isPending, isError, refetch } = useAttempts()
  const [filter, setFilter] = useState<Filter>("all")
  const [search, setSearch] = useState("")

  const visible =
    attempts?.filter((attempt) => {
      const matchesFilter = filter === "all" || attempt.status === filter
      const matchesSearch = `${attempt.examTitle} ${attempt.courseCode}`
        .toLowerCase()
        .includes(search.trim().toLowerCase())
      return matchesFilter && matchesSearch
    }) ?? []

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Exam history" description="Every examination you have attempted." />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Tabs value={filter} onValueChange={(value) => setFilter(value as Filter)}>
          <TabsList>
            <TabsTrigger value="all">All</TabsTrigger>
            <TabsTrigger value="submitted">Submitted</TabsTrigger>
            <TabsTrigger value="auto_submitted">Auto-submitted</TabsTrigger>
          </TabsList>
        </Tabs>
        <InputGroup className="bg-card sm:max-w-xs">
          <InputGroupAddon>
            <Search />
          </InputGroupAddon>
          <InputGroupInput
            placeholder="Search history…"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            aria-label="Search exam history"
          />
        </InputGroup>
      </div>

      <Card>
        <CardContent>
          {isPending ? (
            <ListSkeleton rows={5} />
          ) : isError ? (
            <ErrorState onRetry={() => refetch()} />
          ) : visible.length === 0 ? (
            <EmptyState
              icon={History}
              title={attempts.length === 0 ? "No attempts yet" : "No attempts match"}
              description={
                attempts.length === 0 ? "Exams you take will be listed here." : "Try another filter or search term."
              }
            />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Examination</TableHead>
                  <TableHead className="hidden lg:table-cell">Started</TableHead>
                  <TableHead className="hidden lg:table-cell">Time taken</TableHead>
                  <TableHead className="hidden md:table-cell">Submission</TableHead>
                  <TableHead className="hidden sm:table-cell">Result</TableHead>
                  <TableHead className="text-right">
                    <span className="sr-only">Actions</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {visible.map((attempt) => {
                  const outcome = getOutcome(attempt)
                  return (
                    <TableRow key={attempt.id}>
                      <TableCell>
                        <p className="font-medium">{attempt.examTitle}</p>
                        <p className="text-xs text-muted-foreground">{attempt.courseCode}</p>
                        {/* Smaller screens: details from the hidden columns */}
                        <p className="text-xs text-muted-foreground lg:hidden">
                          {formatDateTime(attempt.startedAt)}
                          {attempt.timeTakenMinutes !== null && ` · ${formatDuration(attempt.timeTakenMinutes)}`}
                        </p>
                        <div className="mt-1 flex flex-wrap gap-1 md:hidden">
                          <StatusBadge status={attempt.status} />
                          <span className="sm:hidden">
                            <StatusBadge status={outcome} />
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="hidden text-muted-foreground lg:table-cell">
                        {formatDateTime(attempt.startedAt)}
                      </TableCell>
                      <TableCell className="hidden text-muted-foreground lg:table-cell">
                        {attempt.timeTakenMinutes === null ? "—" : formatDuration(attempt.timeTakenMinutes)}
                      </TableCell>
                      <TableCell className="hidden md:table-cell">
                        <StatusBadge status={attempt.status} />
                      </TableCell>
                      <TableCell className="hidden sm:table-cell">
                        <StatusBadge status={outcome} />
                      </TableCell>
                      <TableCell className="text-right">
                        {outcome !== "result_pending" && (
                          <Button asChild variant="ghost" size="sm">
                            <Link to={`/student/results/${attempt.id}`}>
                              View<span className="hidden sm:inline"> result</span>
                            </Link>
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
