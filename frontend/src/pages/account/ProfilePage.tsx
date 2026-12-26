import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { Loader2, Mail } from "lucide-react"
import { toast } from "sonner"

import { PageHeader } from "@/components/common/PageHeader"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Separator } from "@/components/ui/separator"
import { useAuth } from "@/hooks/useAuth"
import { getInitials } from "@/lib/user"
import { profileSchema, type ProfileFormValues } from "@/schemas/account"
import { authService } from "@/services/authService"

/**
 * Profile page, shared by both portals (it adapts to the user's role).
 * Used at /student/profile now; the examiner portal reuses it in Stage 5.
 */
export function ProfilePage() {
  const { user, updateUser } = useAuth()

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: { name: user?.name ?? "", phone: user?.phone ?? "" },
  })

  if (!user) return null // PortalLayout already guarantees a user; this keeps TypeScript happy.

  const roleLabel = user.role === "student" ? "Student" : "Examiner"

  // Read-only details from the account record (only the server can change them).
  const accountDetails = [
    { label: "Role", value: roleLabel },
    ...(user.role === "student" ? [{ label: "Registration no.", value: user.registrationNo ?? "Not set" }] : []),
    { label: "Email", value: user.email },
  ]

  async function onSubmit(values: ProfileFormValues) {
    try {
      const saved = await authService.updateProfile({ name: values.name, phone: values.phone })
      updateUser(saved) // updates the name in the top bar too
      reset({ name: saved.name, phone: saved.phone ?? "" }) // saved values become the new "unchanged" state
      toast.success("Profile updated")
    } catch (error) {
      toast.error("Could not save your profile", {
        description: error instanceof Error ? error.message : "Please try again.",
      })
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Profile" description="Your account and personal information." />

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Summary card */}
        <Card className="h-fit">
          <CardContent className="flex flex-col items-center gap-3 pt-2 text-center">
            <Avatar className="size-20">
              <AvatarFallback className="bg-secondary text-2xl text-secondary-foreground">
                {getInitials(user.name)}
              </AvatarFallback>
            </Avatar>
            <div className="space-y-1">
              <p className="text-lg font-semibold">{user.name}</p>
              <p className="flex items-center justify-center gap-1.5 text-sm text-muted-foreground">
                <Mail className="size-3.5" /> {user.email}
              </p>
            </div>
            <Badge variant="secondary">{roleLabel}</Badge>
          </CardContent>
          <Separator />
          <CardContent>
            <dl className="space-y-3">
              {accountDetails.map((detail) => (
                <div key={detail.label} className="flex justify-between gap-4 text-sm">
                  <dt className="text-muted-foreground">{detail.label}</dt>
                  <dd className="text-right font-medium">{detail.value}</dd>
                </div>
              ))}
            </dl>
          </CardContent>
        </Card>

        {/* Editable details */}
        <Card className="lg:col-span-2">
          <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex h-full flex-col gap-(--card-spacing)">
            <CardHeader>
              <CardTitle className="font-semibold">Personal information</CardTitle>
              <CardDescription>Update how your name appears to examiners.</CardDescription>
            </CardHeader>
            <CardContent className="flex-1">
              <FieldGroup>
                <Field data-invalid={!!errors.name}>
                  <FieldLabel htmlFor="name">Full name</FieldLabel>
                  <Input id="name" autoComplete="name" aria-invalid={!!errors.name} {...register("name")} />
                  <FieldError errors={[errors.name]} />
                </Field>
                <Field>
                  <FieldLabel htmlFor="email">Email</FieldLabel>
                  <Input id="email" value={user.email} disabled readOnly />
                  <FieldDescription>Your university email can't be changed here. Contact your department if it's wrong.</FieldDescription>
                </Field>
                <Field data-invalid={!!errors.phone}>
                  <FieldLabel htmlFor="phone">Phone (optional)</FieldLabel>
                  <Input id="phone" type="tel" autoComplete="tel" aria-invalid={!!errors.phone} {...register("phone")} />
                  <FieldError errors={[errors.phone]} />
                </Field>
              </FieldGroup>
            </CardContent>
            <CardFooter className="justify-end gap-2">
              <Button type="button" variant="outline" disabled={!isDirty || isSubmitting} onClick={() => reset()}>
                Cancel
              </Button>
              <Button type="submit" disabled={!isDirty || isSubmitting}>
                {isSubmitting && <Loader2 className="animate-spin" />}
                Save changes
              </Button>
            </CardFooter>
          </form>
        </Card>
      </div>
    </div>
  )
}
