"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { formatDate } from "@/lib/utils/dates"
import { updateUserRoleAction } from "@/features/settings/actions/settings.actions"
import type { UserRow } from "@/features/settings/queries/settings.queries"

interface UsersTableProps {
  users: UserRow[]
  currentUserId: string
}

export function UsersTable({ users, currentUserId }: UsersTableProps) {
  const router = useRouter()
  const [pending, setPending] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<Record<string, string>>({})

  async function handleToggleRole(user: UserRow) {
    const newRole = user.role === "ADMIN" ? "STAFF" : "ADMIN"
    setPending(user.id)
    const result = await updateUserRoleAction({
      userId: user.id,
      role: newRole,
      isActive: user.isActive,
    })
    setPending(null)
    if (!result.success) {
      setFeedback((prev) => ({ ...prev, [user.id]: result.error ?? "Failed" }))
    } else {
      setFeedback((prev) => ({ ...prev, [user.id]: "" }))
      router.refresh()
    }
  }

  async function handleToggleActive(user: UserRow) {
    setPending(user.id)
    const result = await updateUserRoleAction({
      userId: user.id,
      role: user.role,
      isActive: !user.isActive,
    })
    setPending(null)
    if (!result.success) {
      setFeedback((prev) => ({ ...prev, [user.id]: result.error ?? "Failed" }))
    } else {
      setFeedback((prev) => ({ ...prev, [user.id]: "" }))
      router.refresh()
    }
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>User</TableHead>
          <TableHead>Role</TableHead>
          <TableHead>Status</TableHead>
          <TableHead>Last login</TableHead>
          <TableHead>Joined</TableHead>
          <TableHead className="text-right">Actions</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {users.map((user) => (
          <TableRow key={user.id}>
            <TableCell>
              <div>
                <p className="text-sm font-medium">{user.name}</p>
                <p className="text-xs text-muted-foreground">{user.email}</p>
                {feedback[user.id] && (
                  <p className="mt-0.5 text-xs text-destructive">{feedback[user.id]}</p>
                )}
              </div>
            </TableCell>
            <TableCell>
              <Badge variant={user.role === "ADMIN" ? "default" : "secondary"}>{user.role}</Badge>
            </TableCell>
            <TableCell>
              <Badge variant={user.isActive ? "outline" : "destructive"} className="text-xs">
                {user.isActive ? "Active" : "Inactive"}
              </Badge>
            </TableCell>
            <TableCell className="text-sm text-muted-foreground">
              {user.lastLoginAt ? formatDate(user.lastLoginAt) : "Never"}
            </TableCell>
            <TableCell className="text-sm text-muted-foreground">
              {formatDate(user.createdAt)}
            </TableCell>
            <TableCell className="text-right">
              {user.id !== currentUserId ? (
                <div className="flex justify-end gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-7 text-xs"
                    disabled={pending === user.id}
                    onClick={() => handleToggleRole(user)}
                  >
                    Make {user.role === "ADMIN" ? "Staff" : "Admin"}
                  </Button>
                  <Button
                    size="sm"
                    variant={user.isActive ? "outline" : "default"}
                    className="h-7 text-xs"
                    disabled={pending === user.id}
                    onClick={() => handleToggleActive(user)}
                  >
                    {user.isActive ? "Deactivate" : "Activate"}
                  </Button>
                </div>
              ) : (
                <span className="text-xs text-muted-foreground">You</span>
              )}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
