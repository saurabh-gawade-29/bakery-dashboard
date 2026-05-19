"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { toast } from "sonner"
import { Plus, Pencil, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Badge } from "@/components/ui/badge"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog"
import { ConfirmDialog } from "@/components/shared/ConfirmDialog"
import {
  createZoneAction,
  updateZoneAction,
  deleteZoneAction,
} from "@/features/deliveries/actions/delivery.actions"
import {
  DeliveryZoneSchema,
  type DeliveryZoneFormValues,
} from "@/features/deliveries/schemas/delivery.schema"
import { formatCurrency } from "@/lib/utils/currency"
import type { DeliveryZoneRow } from "@/features/deliveries/queries/delivery.queries"

interface DeliveryZoneManagerProps {
  zones: DeliveryZoneRow[]
}

function ZoneForm({
  zone,
  onSave,
  onCancel,
}: {
  zone?: DeliveryZoneRow
  onSave: () => void
  onCancel: () => void
}) {
  const [isPending, setIsPending] = useState(false)

  const {
    register,
    watch,
    setValue,
    handleSubmit,
    formState: { errors },
  } = useForm<DeliveryZoneFormValues>({
    resolver: zodResolver(DeliveryZoneSchema),
    defaultValues: zone
      ? {
          name: zone.name,
          description: zone.description ?? null,
          minKm: zone.minKm ?? undefined,
          maxKm: zone.maxKm ?? undefined,
          flatFee: zone.flatFee,
          isActive: zone.isActive,
          sortOrder: zone.sortOrder,
        }
      : { isActive: true, sortOrder: 0, flatFee: 0 },
  })

  async function onSubmit(data: DeliveryZoneFormValues) {
    setIsPending(true)
    try {
      const result = zone ? await updateZoneAction(zone.id, data) : await createZoneAction(data)

      if (result.success) {
        toast.success(zone ? "Zone updated" : "Zone created")
        onSave()
      } else {
        toast.error(result.error)
      }
    } finally {
      setIsPending(false)
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <Label htmlFor="zone-name">Zone name</Label>
          <Input
            id="zone-name"
            {...register("name")}
            placeholder="e.g. City Centre, Inner Zone"
            className="mt-1"
            autoFocus
          />
          {errors.name && <p className="mt-1 text-xs text-destructive">{errors.name.message}</p>}
        </div>

        <div>
          <Label htmlFor="zone-min">Min km (optional)</Label>
          <Input
            id="zone-min"
            type="number"
            min={0}
            step={0.1}
            placeholder="0"
            {...register("minKm", { valueAsNumber: true })}
            className="mt-1"
          />
        </div>

        <div>
          <Label htmlFor="zone-max">Max km (optional)</Label>
          <Input
            id="zone-max"
            type="number"
            min={0}
            step={0.1}
            placeholder="—"
            {...register("maxKm", { valueAsNumber: true })}
            className="mt-1"
          />
        </div>

        <div>
          <Label htmlFor="zone-fee">Flat fee (₹)</Label>
          <Input
            id="zone-fee"
            type="number"
            min={0}
            step={0.01}
            {...register("flatFee", { valueAsNumber: true })}
            className="mt-1"
          />
          {errors.flatFee && (
            <p className="mt-1 text-xs text-destructive">{errors.flatFee.message}</p>
          )}
        </div>

        <div>
          <Label htmlFor="zone-sort">Sort order</Label>
          <Input
            id="zone-sort"
            type="number"
            step={1}
            {...register("sortOrder", { valueAsNumber: true })}
            className="mt-1"
          />
        </div>

        <div>
          <Label htmlFor="zone-desc">Description (optional)</Label>
          <Input
            id="zone-desc"
            {...register("description")}
            placeholder="Short note about this zone"
            className="mt-1"
          />
        </div>

        <div className="flex items-center gap-3 pt-6">
          <Switch
            id="zone-active"
            checked={watch("isActive") ?? true}
            onCheckedChange={(v) => setValue("isActive", v)}
          />
          <Label htmlFor="zone-active" className="cursor-pointer">
            Active
          </Label>
        </div>
      </div>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={isPending}>
          {isPending ? "Saving…" : zone ? "Save changes" : "Create zone"}
        </Button>
      </DialogFooter>
    </form>
  )
}

export function DeliveryZoneManager({ zones }: DeliveryZoneManagerProps) {
  const router = useRouter()
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<DeliveryZoneRow | null>(null)
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [deleteName, setDeleteName] = useState("")
  const [deleting, setDeleting] = useState(false)

  function openCreate() {
    setEditing(null)
    setDialogOpen(true)
  }

  function openEdit(zone: DeliveryZoneRow) {
    setEditing(zone)
    setDialogOpen(true)
  }

  function onSave() {
    setDialogOpen(false)
    setEditing(null)
    router.refresh()
  }

  async function handleDelete() {
    if (!deleteId) return
    setDeleting(true)
    try {
      const result = await deleteZoneAction(deleteId)
      if (result.success) {
        toast.success("Zone deleted")
        router.refresh()
      } else {
        toast.error(result.error)
      }
    } finally {
      setDeleting(false)
      setDeleteId(null)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-muted-foreground">
            {zones.length} zone{zones.length !== 1 ? "s" : ""}
          </p>
        </div>
        <Button size="sm" onClick={openCreate}>
          <Plus className="mr-2 h-4 w-4" />
          Add zone
        </Button>
      </div>

      {zones.length === 0 ? (
        <div className="rounded-lg border border-dashed py-10 text-center text-sm text-muted-foreground">
          No zones yet. Add your first delivery zone.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Distance range</TableHead>
                <TableHead className="text-right">Flat fee</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Deliveries</TableHead>
                <TableHead className="w-[80px]" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {zones.map((zone) => (
                <TableRow key={zone.id}>
                  <TableCell>
                    <div>
                      <p className="text-sm font-medium">{zone.name}</p>
                      {zone.description && (
                        <p className="text-xs text-muted-foreground">{zone.description}</p>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {zone.minKm !== null || zone.maxKm !== null
                      ? `${zone.minKm ?? 0} – ${zone.maxKm ?? "∞"} km`
                      : "—"}
                  </TableCell>
                  <TableCell className="text-right text-sm font-medium">
                    {formatCurrency(zone.flatFee)}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={zone.isActive ? "secondary" : "outline"}
                      className={`text-xs ${!zone.isActive ? "text-muted-foreground" : ""}`}
                    >
                      {zone.isActive ? "Active" : "Inactive"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {zone.deliveryCount}
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => openEdit(zone)}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-muted-foreground hover:text-destructive"
                        onClick={() => {
                          setDeleteId(zone.id)
                          setDeleteName(zone.name)
                        }}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {/* Create / Edit dialog */}
      <Dialog
        open={dialogOpen}
        onOpenChange={(open) => {
          if (!open) setDialogOpen(false)
        }}
      >
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit zone" : "New delivery zone"}</DialogTitle>
          </DialogHeader>
          <ZoneForm
            zone={editing ?? undefined}
            onSave={onSave}
            onCancel={() => setDialogOpen(false)}
          />
        </DialogContent>
      </Dialog>

      {/* Delete confirm */}
      <ConfirmDialog
        open={!!deleteId}
        onOpenChange={(open) => {
          if (!open) setDeleteId(null)
        }}
        title="Delete zone?"
        description={`"${deleteName}" will be permanently deleted. This cannot be undone.`}
        confirmLabel="Delete"
        onConfirm={handleDelete}
        isLoading={deleting}
        variant="destructive"
      />
    </div>
  )
}
