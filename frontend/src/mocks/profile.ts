import type { UserRole } from "@/types"

/**
 * ⚠️ MOCK academic details shown on the profile page.
 * These come from the university record, so the user can't edit them.
 */
export interface AcademicDetail {
  label: string
  value: string
}

export const MOCK_ACADEMIC_DETAILS: Record<UserRole, AcademicDetail[]> = {
  student: [
    { label: "Registration no.", value: "FA22-BCS-045" },
    { label: "Programme", value: "BS Computer Science" },
    { label: "Department", value: "Computer Science" },
    { label: "Semester", value: "7th" },
  ],
  examiner: [
    { label: "Employee ID", value: "EMP-1043" },
    { label: "Designation", value: "Assistant Professor" },
    { label: "Department", value: "Computer Science" },
  ],
}
