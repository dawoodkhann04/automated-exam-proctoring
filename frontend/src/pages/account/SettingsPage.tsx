import { useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { AlertCircle, Loader2, ShieldCheck } from "lucide-react"
import { toast } from "sonner"

import { PasswordInput } from "@/components/auth/PasswordInput"
import { PageHeader } from "@/components/common/PageHeader"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Field, FieldContent, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Switch } from "@/components/ui/switch"
import { useAuth } from "@/hooks/useAuth"
import { changePasswordSchema, type ChangePasswordFormValues } from "@/schemas/account"
import { authService } from "@/services/authService"
import type { UserRole } from "@/types"

type NotificationOption = { id: string; title: string; description: string; defaultOn: boolean }

/** Different things matter to each role, so each gets its own list. */
const NOTIFICATION_OPTIONS: Record<UserRole, NotificationOption[]> = {
  student: [
    { id: "examReminders", title: "Exam reminders", description: "A reminder before a scheduled exam opens.", defaultOn: true },
    { id: "joinDecisions", title: "Join request decisions", description: "When an examiner accepts or rejects your request.", defaultOn: true },
    { id: "resultsReleased", title: "Results released", description: "When your marks are published.", defaultOn: true },
    { id: "emailCopies", title: "Email copies", description: "Also send these notifications to your email.", defaultOn: false },
  ],
  examiner: [
    { id: "joinRequests", title: "New join requests", description: "When a student asks to join one of your exams.", defaultOn: true },
    { id: "highSeverity", title: "High-severity alerts", description: "When monitoring flags a serious event during a live exam.", defaultOn: true },
    { id: "examFinished", title: "Exam finished", description: "When an exam window closes and results are ready to review.", defaultOn: true },
    { id: "emailCopies", title: "Email copies", description: "Also send these notifications to your email.", defaultOn: false },
  ],
}

const PRIVACY_POINTS: Record<UserRole, string[]> = {
  student: [
    "Webcam monitoring only runs while you are taking an examination.",
    "Snapshots are saved only when a monitoring event is flagged, as evidence for your examiner.",
    "Only authorised examiners can view your evidence and reports.",
    "Evidence is deleted after the retention period set by the university.",
  ],
  examiner: [
    "You can only see students, evidence and results for your own examinations.",
    "Flagged events are suggestions for your review — the system never decides misconduct on its own.",
    "Do not download or share student evidence outside the university's process.",
    "Evidence is deleted after the retention period set by the university.",
  ],
}

function ChangePasswordCard() {
  const { replaceToken } = useAuth()
  const [serverError, setServerError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ChangePasswordFormValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { currentPassword: "", newPassword: "", confirmPassword: "" },
  })

  async function onSubmit(values: ChangePasswordFormValues) {
    setServerError(null)
    try {
      const token = await authService.changePassword(values.currentPassword, values.newPassword)
      replaceToken(token) // this device stays logged in; all others are signed out
      reset()
      toast.success("Password changed", { description: "Other devices have been signed out." })
    } catch (error) {
      setServerError(error instanceof Error ? error.message : "Could not change your password.")
    }
  }

  return (
    <Card>
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-(--card-spacing)">
        <CardHeader>
          <CardTitle className="font-semibold">Change password</CardTitle>
          <CardDescription>Use at least 8 characters, with a letter and a number.</CardDescription>
        </CardHeader>
        <CardContent>
          <FieldGroup>
            {serverError && (
              <Alert variant="destructive">
                <AlertCircle />
                <AlertDescription>{serverError}</AlertDescription>
              </Alert>
            )}
            <Field data-invalid={!!errors.currentPassword}>
              <FieldLabel htmlFor="currentPassword">Current password</FieldLabel>
              <PasswordInput
                id="currentPassword"
                autoComplete="current-password"
                aria-invalid={!!errors.currentPassword}
                {...register("currentPassword")}
              />
              <FieldError errors={[errors.currentPassword]} />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field data-invalid={!!errors.newPassword}>
                <FieldLabel htmlFor="newPassword">New password</FieldLabel>
                <PasswordInput
                  id="newPassword"
                  autoComplete="new-password"
                  aria-invalid={!!errors.newPassword}
                  {...register("newPassword")}
                />
                <FieldError errors={[errors.newPassword]} />
              </Field>
              <Field data-invalid={!!errors.confirmPassword}>
                <FieldLabel htmlFor="confirmNewPassword">Confirm new password</FieldLabel>
                <PasswordInput
                  id="confirmNewPassword"
                  autoComplete="new-password"
                  aria-invalid={!!errors.confirmPassword}
                  {...register("confirmPassword")}
                />
                <FieldError errors={[errors.confirmPassword]} />
              </Field>
            </div>
          </FieldGroup>
        </CardContent>
        <CardFooter className="justify-end">
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting && <Loader2 className="animate-spin" />}
            Update password
          </Button>
        </CardFooter>
      </form>
    </Card>
  )
}

function NotificationsCard({ role }: { role: UserRole }) {
  const options = NOTIFICATION_OPTIONS[role]
  // Saved only in this page's memory for now; Phase 2 stores preferences in the database.
  const [enabled, setEnabled] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(options.map((o) => [o.id, o.defaultOn])),
  )

  function toggle(id: string, value: boolean) {
    setEnabled((prev) => ({ ...prev, [id]: value }))
    toast.success("Preference saved")
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-semibold">Notifications</CardTitle>
        <CardDescription>Choose what you want to be told about.</CardDescription>
      </CardHeader>
      <CardContent>
        <FieldGroup>
          {options.map((option) => (
            <Field key={option.id} orientation="horizontal">
              <FieldContent>
                <FieldLabel htmlFor={option.id}>{option.title}</FieldLabel>
                <FieldDescription>{option.description}</FieldDescription>
              </FieldContent>
              <Switch
                id={option.id}
                checked={enabled[option.id]}
                onCheckedChange={(value) => toggle(option.id, value)}
              />
            </Field>
          ))}
        </FieldGroup>
      </CardContent>
    </Card>
  )
}

function PrivacyCard({ role }: { role: UserRole }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 font-semibold">
          <ShieldCheck className="size-4 text-primary" /> Privacy &amp; monitoring data
        </CardTitle>
        <CardDescription>{role === "student" ? "How your examination data is handled." : "Your responsibilities with student data."}</CardDescription>
      </CardHeader>
      <CardContent>
        <ul className="list-disc space-y-2 pl-5 text-sm text-muted-foreground">
          {PRIVACY_POINTS[role].map((point) => (
            <li key={point}>{point}</li>
          ))}
        </ul>
      </CardContent>
    </Card>
  )
}

/** Settings page, shared by both portals (/student/settings and /examiner/settings). */
export function SettingsPage() {
  const { user } = useAuth()
  const role = user?.role ?? "student"

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Settings" description="Manage your password, notifications and privacy." />
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="flex flex-col gap-6">
          <ChangePasswordCard />
        </div>
        <div className="flex flex-col gap-6">
          <NotificationsCard role={role} />
          <PrivacyCard role={role} />
        </div>
      </div>
    </div>
  )
}
