"use client";

import { ShieldCheck, Trash2 } from "@gorth-com/primitive/cores/lucide";
import { Button } from "@gorth-com/primitive/custom/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@gorth-com/primitive/default/card";
import { Checkbox } from "@gorth-com/primitive/default/checkbox";
import { Toaster } from "@gorth-com/primitive/custom/toast";
import { ChangePasswordForm } from "@/components/form/change-password-form";
import { ProfileForm } from "@/components/form/profile";

function TwoFactorCard() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Two-factor authentication</CardTitle>
        <CardDescription>
          Add another layer of protection when signing in.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="flex items-start gap-3">
          <ShieldCheck className="text-primary size-5 shrink-0" />
          <p className="text-muted-foreground text-sm">
            Two-factor authentication is not enabled for this account.
          </p>
        </div>
        <Button className="w-fit" disabled variant="outline">
          Enable two-factor authentication
        </Button>
      </CardContent>
    </Card>
  );
}

function DeleteAccountCard() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Delete account</CardTitle>
        <CardDescription>This action cannot be undone.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <label className="flex items-center gap-2 text-sm">
          <Checkbox />I confirm that I want to deactivate my account
        </label>
        <Button className="w-fit" disabled variant="destructive">
          <Trash2 className="size-4" />
          Deactivate account
        </Button>
      </CardContent>
    </Card>
  );
}

export function SecuritySettingsPage() {
  return (
    <Toaster>
      <div className="grid gap-6 lg:grid-cols-3">
        <ProfileForm />
        <div className="flex flex-col gap-6 lg:col-span-1">
          <ChangePasswordForm />
          <TwoFactorCard />
          <DeleteAccountCard />
        </div>
      </div>
    </Toaster>
  );
}
