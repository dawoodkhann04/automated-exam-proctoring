import { useNavigate } from "react-router"
import { toast } from "sonner"

import { BackLink } from "@/components/common/BackLink"
import { PageHeader } from "@/components/common/PageHeader"
import { ExamForm } from "@/components/examiner/ExamForm"
import { DEFAULT_EXAM_VALUES } from "@/config/examDefaults"
import { useCreateExam } from "@/hooks/queries/useExaminer"
import type { ExamDetailsValues } from "@/schemas/exam"

export function CreateExamPage() {
  const navigate = useNavigate()
  const createExam = useCreateExam()

  async function handleSubmit(values: ExamDetailsValues) {
    try {
      const exam = await createExam.mutateAsync(values)
      toast.success("Draft created", { description: "Now add the questions." })
      // Next step in the flow: questions → schedule → publish.
      navigate(`/examiner/exams/${exam.id}/questions`)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't create the examination.")
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <BackLink to="/examiner/exams">Back to examinations</BackLink>
      <PageHeader
        title="Create examination"
        description="Saved as a draft. You'll add questions and a schedule next, then publish."
      />
      <ExamForm
        defaultValues={DEFAULT_EXAM_VALUES}
        submitLabel="Create draft"
        cancelTo="/examiner/exams"
        onSubmit={handleSubmit}
      />
    </div>
  )
}
