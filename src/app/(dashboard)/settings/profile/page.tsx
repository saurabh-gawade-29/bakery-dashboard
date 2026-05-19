import type { Metadata } from "next"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { getBusinessSettings } from "@/features/settings/queries/settings.queries"
import { ProfileForm } from "@/features/settings/components/ProfileForm"

export const metadata: Metadata = { title: "Profile — Settings" }

export default async function ProfileSettingsPage() {
  const settings = await getBusinessSettings()

  return (
    <Card>
      <CardHeader>
        <CardTitle>Business profile</CardTitle>
        <CardDescription>
          Your bakery&apos;s name, contact details, and address. Printed on invoices and quotations.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ProfileForm settings={settings} />
      </CardContent>
    </Card>
  )
}
