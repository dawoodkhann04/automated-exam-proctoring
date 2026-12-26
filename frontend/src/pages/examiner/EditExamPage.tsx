import { Lock } from "lucide-react"
import { useNavigate, useParams } from "react-router"
import { toast } from "sonner"

import { BackLink } from "@/components/common/BackLink"
import { EmptyState } from "@/components/common/EmptyState"
import { ErrorState } from "@/components/common/ErrorState"
import { PageHeader } from "@/components/common/PageHeader"
import { CardGridSkeleton } from "@/components/common/Skeletons"
import { ExamForm } from "@/components/examiner/ExamForm"
import { examToFormValues } from "@/config/examDefaults"
import { useExaminerExam, useUpdateExam } from "@/hooks/queries/useExaminer"
import { isExamEditable } from "@/lib/exams"
import type { ExamDetailsValues } from "@/schemas/exam"

export function EditExamPage() {
  const { examId = "" } = useParams()
  const navigate = useNavigate()
  const { data: exam, isPending, isError, refetch } = useExaminerExam(examId)
  const updateExam = useUpdateExam()
  const detailPath = `/examiner/exams/${examId}`

  async function handleSubmit(values: ExamDetailsValues) {
    try {
      await updateExam.mutateAsync({ examId, values })
      toast.success("Changes saved")
      navigate(detailPath)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't save the changes.")
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <BackLink to={detailPath}>Back to examination</BackLink>
      {isPending ? (
        <CardGridSkeleton count={2} />
      ) : isError ? (
        <ErrorState onRetry={() => refetch()} />
      ) : !exam ? (
        <EmptyState icon={Lock} title="Examination not found" />
      ) : !isExamEditable(exam) ? (
        <EmptyState
          icon={Lock}
          title="This examination can no longer be edited"
          description="It has already opened to students. Changing it now would be unfair to students who started."
        />
      ) : (
        <>
          <PageHeader title="Edit examination" description={`${exam.courseCode} · ${exam.title}`} />
          <ExamForm
            defaultValues={examToFormValues(exam)}
            submitLabel="Save changes"
            cancelTo={detailPath}
            onSubmit={handleSubmit}
          />
        </>
      )}
    </div>
  )
}
