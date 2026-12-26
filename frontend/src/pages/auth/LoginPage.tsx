import { useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { AlertCircle, Info, Loader2 } from "lucide-react"
import { Link, useNavigate } from "react-router"

import { PasswordInput } from "@/components/auth/PasswordInput"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { useAuth } from "@/hooks/useAuth"
import { loginSchema, type LoginFormValues } from "@/schemas/auth"
import { DEMO_PASSWORD } from "@/services/authService"

export function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  // Error from the "server" (wrong password etc.), shown above the form.
  const [serverError, setServerError] = useState<string | null>(null)

  /*
   * useForm keeps track of every field's value and error for us.
   * - register("email") connects an <input> to the form.
   * - handleSubmit(onSubmit) validates with loginSchema first and only
   *   calls onSubmit when everything is valid.
   */
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  })

  async function onSubmit(values: LoginFormValues) {
    setServerError(null)
    try {
      const user = await login(values)
      // Role decides which portal opens (the "decision based on role" in the flowchart).
      navigate(`/${user.role}`, { replace: true })
    } catch (error) {
      setServerError(error instanceof Error ? error.message : "Something went wrong. Please try again.")
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-xl font-semibold">Welcome back</CardTitle>
          <CardDescription>Log in to your student or examiner account.</CardDescription>
        </CardHeader>
        <CardContent>
          {/* noValidate: let our own rules show errors instead of the browser's popups */}
          <form onSubmit={handleSubmit(onSubmit)} noValidate>
            <FieldGroup>
              {serverError && (
                <Alert variant="destructive">
                  <AlertCircle />
                  <AlertTitle>Login failed</AlertTitle>
                  <AlertDescription>{serverError}</AlertDescription>
                </Alert>
              )}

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

              <Field data-invalid={!!errors.password}>
                <FieldLabel htmlFor="password">Password</FieldLabel>
                <PasswordInput
                  id="password"
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  aria-invalid={!!errors.password}
                  {...register("password")}
                />
                <FieldError errors={[errors.password]} />
              </Field>

              <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
                {isSubmitting && <Loader2 className="animate-spin" />}
                {isSubmitting ? "Logging in…" : "Log in"}
              </Button>

              <p className="text-center text-sm text-muted-foreground">
                Don&apos;t have an account?{" "}
                <Link to="/register" className="font-medium text-primary hover:underline">
                  Register
                </Link>
              </p>
            </FieldGroup>
          </form>
        </CardContent>
      </Card>

      {/* Development helper: remove when real authentication is connected (Phase 2). */}
      <Alert>
        <Info />
        <AlertTitle>Demo accounts</AlertTitle>
        <AlertDescription>
          <p>
            Student: <code className="font-mono text-foreground">student@demo.edu</code>
          </p>
          <p>
            Examiner: <code className="font-mono text-foreground">examiner@demo.edu</code>
          </p>
          <p>
            Password: <code className="font-mono text-foreground">{DEMO_PASSWORD}</code>
          </p>
        </AlertDescription>
      </Alert>
    </div>
  )
}
