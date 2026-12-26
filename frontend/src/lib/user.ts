/** "Ayesha Khan" → "AK" for avatar circles. Titles like "Dr." are skipped. */
export function getInitials(name: string) {
  return name
    .split(" ")
    .filter((part) => part && !part.endsWith("."))
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("")
}
