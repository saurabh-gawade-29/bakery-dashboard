import type { Metadata } from "next"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { getBusinessSettings } from "@/features/settings/queries/settings.queries"
import { BrandingForm } from "@/features/settings/components/BrandingForm"

export const metadata: Metadata = { title: "Branding — Settings" }

export default async function BrandingSettingsPage() {
  const settings = await getBusinessSettings()

  return (
    <Card>
      <CardHeader>
        <CardTitle>Branding &amp; invoices</CardTitle>
        <CardDescription>
          Invoice number format, tax label, and bank details printed on invoices.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <BrandingForm settings={settings} />
      </CardContent>
    </Card>
  )
}
