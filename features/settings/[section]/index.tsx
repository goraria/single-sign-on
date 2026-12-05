"use client";

import { AccountPreviewForm, ProfilePreviewForm } from "@/components/form/settings-preview";

import { AppearanceSettings, DisplaySettings, NotificationSettings } from "@/components/form/appearance-settings";
import { ContentSection } from "@/components/preference/content-section";

export function ProfileSettings() {
  return (
    <ContentSection title="Profile" description="Profile form preview. Edit your saved profile in Security settings.">
      <ProfilePreviewForm />
    </ContentSection>
  );
}

export function AccountSettings() {
  return (
    <ContentSection title="Account" description="Account form preview. These fields do not update your saved account.">
      <AccountPreviewForm />
    </ContentSection>
  );
}


export { AppearanceSettings, DisplaySettings, NotificationSettings };
