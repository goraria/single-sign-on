"use client";
import { SelectionProvider } from "./components/use-mail";
import { SidebarProvider } from "@gorth-com/primitive/custom/sidebar";

import { MailSidebar } from "./components/mail-sidebar";

import { mails } from "./components/data";
import { MailComponent } from "./components/mail";
import { DEFAULT_MAIL_LAYOUT } from "./components/mail-layout-config";

export default function Page() {
  const layout = [...DEFAULT_MAIL_LAYOUT];

  return (
    <SelectionProvider>
      <div className="relative h-full">
        <SidebarProvider className="h-full min-h-0">
          <MailSidebar />
          <div className="min-w-0 flex-1">
            <div className="h-dvh min-h-0 overflow-hidden">
              <MailComponent mails={mails} defaultLayout={layout} />
            </div>
          </div>
        </SidebarProvider>
      </div>
    </SelectionProvider>
  );
}
