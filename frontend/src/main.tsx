import { StrictMode } from "react"
import { QueryClientProvider } from "@tanstack/react-query"
import { createRoot } from "react-dom/client"

import { Toaster } from "@/components/ui/sonner"
import { TooltipProvider } from "@/components/ui/tooltip"
import { AuthProvider } from "@/context/AuthProvider"
import { queryClient } from "@/lib/queryClient"

import App from "./App.tsx"
import "./index.css"

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    {/* Shares loaded data (exams, results…) between pages via useQuery() */}
    <QueryClientProvider client={queryClient}>
      {/* Makes the logged-in user available to every page via useAuth() */}
      <AuthProvider>
        {/* Needed once at the top so any component can show tooltips */}
        <TooltipProvider>
          <App />
          {/* Where toast notifications appear (bottom-right) */}
          <Toaster position="bottom-right" />
        </TooltipProvider>
      </AuthProvider>
    </QueryClientProvider>
  </StrictMode>,
)
