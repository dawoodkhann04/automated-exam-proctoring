import { useState } from "react"
import { Controller, useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { AlertCircle, GraduationCap, Loader2, Presentation, type LucideIcon } from "lucide-react"
import { Link, useNavigate } from "react-router"
import { toast } from "sonner"

import { PasswordInput } from "@/components/auth/PasswordInput"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
  FieldTitle,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { useAuth } from "@/hooks/useAuth"
import { registerSchema, type RegisterFormValues } from "@/schemas/auth"
import type { UserRole } from "@/types"

const ROLE_OPTIONS: { value: UserRole; title: string; description: string; icon: LucideIcon }[] = [
  { value: "student", title: "Student", description: "Join and take examinations", icon: GraduationCap },
  { value: "examiner", title: "Examiner", description: "Create exams and review reports", icon: Presentation },
]

export function RegisterPage() {
  const { register: registerAccount } = useAuth()
  const navigate = useNavigate()
  const [serverError, setServerError] = useState<string | null>(null)

  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      role: "student",
      name: "",
      email: "",
      password: "",
      confirmPassword: "",
      acceptTerms: false,
    },
  })

  async function onSubmit(values: RegisterFormValues) {
    setServerError(null)
    try {
      // Only send what the account needs (not confirmPassword / acceptTerms).
      const user = await registerAccount({
        name: values.name,
        email: values.email,
        password: values.password,
        role: values.role,
      })
      toast.success("Account created", { description: `Welcome, ${user.name}!` })
      navigate(`/${user.role}`, { replace: true })
    } catch (error) {
      setServerError(error instanceof Error ? error.message : "Something went wrong. Please try again.")
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl font-semibold">Create your account</CardTitle>
        <CardDescription>Register as a student or an examiner.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} noValidate>
          <FieldGroup>
            {serverError && (
              <Alert variant="destructive">
                <AlertCircle />
                <AlertTitle>Registration failed</AlertTitle>
                <AlertDescription>{serverError}</AlertDescription>
              </Alert>
            )}

            {/*
              Radio groups and checkboxes aren't plain <input>s, so we connect them
              with <Controller>, which passes `value` and `onChange` to the component.
            */}
            <Controller
              name="role"
              control={control}
              render={({ field }) => (
                <FieldSet data-invalid={!!errors.role}>
                  <FieldLegend variant="label">I am a</FieldLegend>
                  <RadioGroup value={field.value} onValueChange={field.onChange} className="grid grid-cols-2 gap-3">
                    {ROLE_OPTIONS.map(({ value, title, description, icon: Icon }) => (
                      <FieldLabel key={value} htmlFor={`role-${value}`}>
                        <Field orientation="horizontal">
                          <Icon className="size-4 shrink-0 text-primary" />
                          <FieldContent>
                            <FieldTitle>{title}</FieldTitle>
                            <FieldDescription className="text-xs">{description}</FieldDescription>
                          </FieldContent>
                          <RadioGroupItem value={value} id={`role-${value}`} className="sr-only" />
                        </Field>
                      </FieldLabel>
                    ))}
                  </RadioGroup>
                  <FieldError errors={[errors.role]} />
                </FieldSet>
              )}
            />

            <Field data-invalid={!!errors.name}>
              <FieldLabel htmlFor="name">Full name</FieldLabel>
              <Input id="name" autoComplete="name" placeholder="e.g. Ayesha Khan" aria-invalid={!!errors.name} {...register("name")} />
              <FieldError errors={[errors.name]} />
            </Field>

            <Field data-invalid={!!errors.email}>
              <FieldLabel htmlFor="email">Email</FieldLabel>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                placeholder="you@university.edu"
                aria-invalid={!!errors.email}
                {...register("email")}
              />
              <FieldError errors={[errors.email]} />
            </Field>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field data-invalid={!!errors.password}>
                <FieldLabel htmlFor="password">Password</FieldLabel>
                <PasswordInput id="password" autoComplete="new-password" aria-invalid={!!errors.password} {...register("password")} />
                <FieldError errors={[errors.password]} />
              </Field>
              <Field data-invalid={!!errors.confirmPassword}>
                <FieldLabel htmlFor="confirmPassword">Confirm password</FieldLabel>
                <PasswordInput
                  id="confirmPassword"
                  autoComplete="new-password"
                  aria-invalid={!!errors.confirmPassword}
                  {...register("confirmPassword")}
                />
                <FieldError errors={[errors.confirmPassword]} />
              </Field>
            </div>
            <FieldDescription className="-mt-4">At least 8 characters, with a letter and a number.</FieldDescription>

            <Controller
              name="acceptTerms"
              control={control}
              render={({ field }) => (
                <Field orientation="horizontal" data-invalid={!!errors.acceptTerms}>
                  <Checkbox
                    id="acceptTerms"
                    checked={field.value}
                    onCheckedChange={(checked) => field.onChange(checked === true)}
                    aria-invalid={!!errors.acceptTerms}
                  />
                  <FieldContent>
                    <FieldLabel htmlFor="acceptTerms" className="font-normal">
                      I agree to the examination and webcam monitoring policy.
                    </FieldLabel>
                    <FieldError errors={[errors.acceptTerms]} />
                  </FieldContent>
                </Field>
              )}
            />

            <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="animate-spin" />}
              {isSubmitting ? "Creating account…" : "Create account"}
            </Button>

            <p className="text-center text-sm text-muted-foreground">
              Already have an account?{" "}
              <Link to="/login" className="font-medium text-primary hover:underline">
                Log in
              </Link>
            </p>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  )
}
