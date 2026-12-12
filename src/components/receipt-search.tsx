"use client";

import { ArrowRight, Search } from "lucide-react";
import { useFormStatus } from "react-dom";
import { findReceipts } from "@/app/actions";

function Submit() {
  const { pending } = useFormStatus();
  return <button className="receipt-submit" disabled={pending}>
    {pending ? "Searching…" : "Find receipts"} <ArrowRight size={16} aria-hidden />
  </button>;
}

export function ReceiptSearch({ query = "" }: { query?: string }) {
  return <form action={findReceipts} className="receipt-search">
    <Search size={19} aria-hidden />
    <input name="q" aria-label="Search for a Dubai venue" placeholder="Search a Dubai spot…" defaultValue={query} maxLength={80} required />
    <Submit />
  </form>;
}
