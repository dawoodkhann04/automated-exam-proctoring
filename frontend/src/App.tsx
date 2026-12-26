import { RouterProvider } from "react-router/dom"

import { router } from "@/routes/router"

/** Root component: hands control to React Router (see src/routes/router.tsx). */
function App() {
  return <RouterProvider router={router} />
}

export default App
