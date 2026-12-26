import { useNavigation } from "react-router"

/**
 * A thin animated bar at the very top of the screen while the next page's
 * code is downloading (see the `lazy` routes in router.tsx).
 */
export function NavigationProgress() {
  const navigation = useNavigation()
  if (navigation.state === "idle") return null

  return (
    <div role="progressbar" aria-label="Loading page" className="fixed inset-x-0 top-0 z-50 h-0.5 overflow-hidden bg-primary/20">
      <div className="h-full w-1/3 animate-[nav-progress_1s_ease-in-out_infinite] bg-primary" />
    </div>
  )
}
