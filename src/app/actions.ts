"use server";

import { randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { classifyTypedQuery, cleanQuery } from "@/lib/receipt-model";
import { DemoLimit, searchWithSession } from "@/lib/receipts";

export async function findReceipts(form: FormData) {
  const input = form.get("q");
  const query = typeof input === "string" ? cleanQuery(input) : "";
  if (!query) redirect("/");
  const target = classifyTypedQuery(query);
  if (target.kind === "category") redirect(`/results?category=${target.category}`);
  const params = new URLSearchParams({ q: query });
  if (target.kind === "unsupported") redirect(`/results?${params}`);

  const cookie = await cookies();
  let session = cookie.get("receipts-session")?.value;
  if (!session || !/^[a-f0-9-]{36}$/.test(session)) {
    session = randomUUID();
    cookie.set("receipts-session", session, { httpOnly: true, sameSite: "lax", path: "/" });
  }
  try {
    await searchWithSession(target.venue, session);
  } catch (error) {
    params.set("status", error instanceof DemoLimit ? "limit" : "unavailable");
  }
  redirect(`/results?${params}`);
}
