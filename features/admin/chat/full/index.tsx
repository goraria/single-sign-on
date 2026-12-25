"use client";
import { SelectionProvider } from "./components/use-chat";
import { SidebarProvider } from "@gorth-com/primitive/custom/sidebar";

import { ChatHeader } from "./components/chat-header";
import { ChatSidebar } from "./components/chat-sidebar";

import { Chat } from "./components/chat";
import { conversations } from "./components/data";

export default function Page() {
  return (
    <SelectionProvider>
      <div className="[--header-height:calc(--spacing(14))]">
        <SidebarProvider className="flex flex-col">
          <ChatHeader />
          <div className="flex flex-1">
            <ChatSidebar />
            <Chat conversations={conversations} />
          </div>
        </SidebarProvider>
      </div>
    </SelectionProvider>
  );
}
