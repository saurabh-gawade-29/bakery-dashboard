import { redirect } from "next/navigation"

// The dashboard root redirects to /overview.
// This file exists solely to handle the bare "/" → "/overview" redirect
// without exposing it to users.
export default function DashboardRootPage() {
  redirect("/overview")
}
