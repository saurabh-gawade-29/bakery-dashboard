import type { Metadata } from "next"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { getBusinessSettings } from "@/features/settings/queries/settings.queries"
import { PricingForm } from "@/features/settings/components/PricingForm"

export const metadata: Metadata = { title: "Pricing — Settings" }

export default async function PricingSettingsPage() {
  const settings = await getBusinessSettings()

  return (
    <Card>
      <CardHeader>
        <CardTitle>Pricing &amp; financials</CardTitle>
        <CardDescription>
          Currency, tax rate, and labor/overhead rates used across recipe costing and analytics.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <PricingForm settings={settings} />
      </CardContent>
    </Card>
  )
}
