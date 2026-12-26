import { QueryClient } from "@tanstack/react-query"

/**
 * The shared TanStack Query cache for the whole app.
 * - staleTime: data counts as "fresh" for 30 s, so moving between pages
 *   doesn't reload it every time.
 * - retry: 1 → try a failed request once more before showing an error.
 */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
    },
  },
})
