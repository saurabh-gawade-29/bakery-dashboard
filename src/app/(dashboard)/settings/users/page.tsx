import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { requireAuth } from "@/lib/auth/session"
import { can } from "@/lib/permissions/can"
import { getAllUsers } from "@/features/settings/queries/settings.queries"
import { UsersTable } from "@/features/settings/components/UsersTable"

export const metadata: Metadata = { title: "Users — Settings" }

export default async function UsersSettingsPage() {
  const user = await requireAuth()
  if (!can(user, "read", "users")) redirect("/settings")

  const users = await getAllUsers()

  return (
    <Card>
      <CardHeader>
        <CardTitle>Users</CardTitle>
        <CardDescription>
          Manage user accounts and roles. ADMIN users have full system access.
        </CardDescription>
      </CardHeader>
      <CardContent className="p-0">
        <UsersTable users={users} currentUserId={user.id} />
      </CardContent>
    </Card>
  )
}
