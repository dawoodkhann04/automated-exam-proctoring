import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react"
import { toast } from "sonner"

import { AUTH_STORAGE_KEY } from "@/config/storage"
import { SESSION_EXPIRED_EVENT, tokenStorage } from "@/lib/apiClient"
import { queryClient } from "@/lib/queryClient"
import { authService, type AuthSession, type LoginInput, type RegisterInput } from "@/services/authService"
import type { CurrentUser } from "@/types"

import { AuthContext, type AuthContextValue } from "./auth-context"

/**
 * After login we keep two things in localStorage so a page refresh stays logged in:
 *  - the token (the real proof of login, checked by the server on every request)
 *  - the user's details (just for showing the name/role instantly).
 * The details alone give no access: without a valid token the server refuses everything.
 */
function loadSavedUser(): CurrentUser | null {
  if (!tokenStorage.get()) return null
  try {
    const saved = localStorage.getItem(AUTH_STORAGE_KEY)
    return saved ? (JSON.parse(saved) as CurrentUser) : null
  } catch {
    return null
  }
}

/** Wrap the app in this once (see main.tsx) so every page can call useAuth(). */
export function AuthProvider({ children }: { children: ReactNode }) {
  // The function form runs loadSavedUser only once, on first render.
  const [user, setUser] = useState<CurrentUser | null>(loadSavedUser)

  const saveUser = useCallback((next: CurrentUser | null) => {
    setUser(next)
    if (next) localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(next))
    else localStorage.removeItem(AUTH_STORAGE_KEY)
  }, [])

  /** Forget the login in this browser (token, user and all loaded data). */
  const clearSession = useCallback(() => {
    tokenStorage.clear()
    saveUser(null)
    // Forget all loaded data so the next person on this browser can't see it.
    queryClient.clear()
  }, [saveUser])

  const startSession = useCallback(
    ({ user: next, token }: AuthSession) => {
      tokenStorage.set(token)
      saveUser(next)
      return next
    },
    [saveUser],
  )

  const login = useCallback(
    async (input: LoginInput) => startSession(await authService.login(input)),
    [startSession],
  )

  // Log straight in after registering (as in the flowchart).
  const register = useCallback(
    async (input: RegisterInput) => startSession(await authService.register(input)),
    [startSession],
  )

  const logout = useCallback(async () => {
    try {
      await authService.logout() // the server makes the token unusable
    } catch {
      // Already expired or server unreachable: still log out locally.
    }
    clearSession()
  }, [clearSession])

  const updateUser = useCallback((next: CurrentUser) => saveUser(next), [saveUser])
  const replaceToken = useCallback((token: string) => tokenStorage.set(token), [])

  // On app start, ask the server who we are: refreshes the saved details and
  // catches tokens that expired or were logged out while the tab was closed.
  // (An invalid token triggers SESSION_EXPIRED_EVENT, handled below.)
  const hadSavedLogin = user !== null
  useEffect(() => {
    if (!hadSavedLogin) return
    authService.getMe().then(saveUser, () => {})
    // Run once on start only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // The API client fires this when the server rejects our token.
  useEffect(() => {
    function onExpired() {
      clearSession()
      toast.error("Your session has ended", { description: "Please log in again." })
    }
    window.addEventListener(SESSION_EXPIRED_EVENT, onExpired)
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, onExpired)
  }, [clearSession])

  // useMemo keeps the same object between renders unless something changed.
  const value = useMemo<AuthContextValue>(
    () => ({ user, login, register, logout, updateUser, replaceToken }),
    [user, login, register, logout, updateUser, replaceToken],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
