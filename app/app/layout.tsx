"use client";

import { useEffect, useState } from "react";
import AppShell from "@/components/layout/AppShell";
import NewTicketModal, { NEW_TICKET_EVENT } from "@/components/ticket/NewTicketModal";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const [search, setSearch] = useState("");
  const [ticketOpen, setTicketOpen] = useState(false);

  useEffect(() => {
    const handler = () => setTicketOpen(true);
    window.addEventListener(NEW_TICKET_EVENT, handler);
    return () => window.removeEventListener(NEW_TICKET_EVENT, handler);
  }, []);

  return (
    <>
      <AppShell search={search} onSearch={setSearch} onNewTicket={() => setTicketOpen(true)}>
        {children}
      </AppShell>
      <NewTicketModal open={ticketOpen} onClose={() => setTicketOpen(false)} />
    </>
  );
}
