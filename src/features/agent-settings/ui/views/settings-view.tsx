'use client'

import { useQuery } from '@tanstack/react-query'

import { AppSettingsSection } from '@/features/agent-settings/ui/components/app-settings-section'
import { CompanyInfoSection } from '@/features/agent-settings/ui/components/company-info-section'
import { CustomerBrandSection } from '@/features/agent-settings/ui/components/customer-brand-section'
import { HeadshotUpload } from '@/features/agent-settings/ui/components/headshot-upload'
import { IdentityContactSection } from '@/features/agent-settings/ui/components/identity-contact-section'
import { IntegrationsSection } from '@/features/agent-settings/ui/components/integrations-section'
import { OfficeTvsSection } from '@/features/agent-settings/ui/components/office-tvs-section'
import { ProfileHeaderCard } from '@/features/agent-settings/ui/components/profile-header-card'
import { PageBar } from '@/shared/components/page-bar'
import { LoadingState } from '@/shared/components/states/loading-state'
import { Can } from '@/shared/domains/permissions/ui/can'
import { useTRPC } from '@/trpc/helpers'

export function SettingsView() {
  const trpc = useTRPC()
  const { data: profile, isLoading } = useQuery(trpc.agentSettingsRouter.getProfile.queryOptions())

  if (isLoading) {
    return <LoadingState title="Loading settings..." />
  }

  if (!profile) {
    return null
  }

  return (
    <div className="page-scroll">
      <div className="mx-auto flex max-w-4xl flex-col gap-(--gutter) md:pb-8">
        <PageBar>
          <h1 className="text-3xl font-bold">Settings</h1>
          <p className="text-muted-foreground">Manage your profile, preferences, and account settings.</p>
        </PageBar>
        <ProfileHeaderCard profile={profile} />
        <HeadshotUpload profile={profile} />
        <div className="grid gap-(--gutter) lg:grid-cols-2">
          <IdentityContactSection profile={profile} />
          <AppSettingsSection />
          <CustomerBrandSection profile={profile} />
          <IntegrationsSection />
          <CompanyInfoSection />
        </div>
        <Can permission={['manage', 'all']}>
          <OfficeTvsSection />
        </Can>
      </div>
    </div>
  )
}
