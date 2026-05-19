import type { Metadata } from "next"
import { Truck, Map } from "lucide-react"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { requireAuth, assertPermission } from "@/lib/auth/session"
import {
  getDeliveryZones,
  getDeliverySettings,
} from "@/features/deliveries/queries/delivery.queries"
import { DeliverySettingsForm } from "@/features/deliveries/components/DeliverySettingsForm"
import { DeliveryZoneManager } from "@/features/deliveries/components/DeliveryZoneManager"

export const metadata: Metadata = { title: "Delivery — Settings" }

export default async function DeliverySettingsPage() {
  const user = await requireAuth()
  await assertPermission(user, "update", "settings")

  const [settings, zones] = await Promise.all([getDeliverySettings(), getDeliveryZones()])

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Truck className="h-4 w-4" />
            Pricing &amp; surcharges
          </CardTitle>
          <CardDescription>
            Default delivery fees, distance rates, and surcharge amounts applied when creating
            deliveries.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <DeliverySettingsForm settings={settings} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Map className="h-4 w-4" />
            Delivery zones
          </CardTitle>
          <CardDescription>
            Named geographic zones with fixed fees used in zone-based pricing.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <DeliveryZoneManager zones={zones} />
        </CardContent>
      </Card>
    </div>
  )
}
