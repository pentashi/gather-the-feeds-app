"use server";

import { randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { isCategory } from "@/lib/receipt-model";
import { cleanQuery, DemoLimit, searchWithSession } from "@/lib/receipts";

export async function findReceipts(form: FormData) {
  const input = form.get("q");
  const query = typeof input === "string" ? cleanQuery(input) : "";
  if (!query) redirect("/");
  const category = query.toLowerCase();
  if (isCategory(category)) redirect(`/results?category=${category}`);

  const cookie = await cookies();
  let session = cookie.get("receipts-session")?.value;
  if (!session || !/^[a-f0-9-]{36}$/.test(session)) {
    session = randomUUID();
    cookie.set("receipts-session", session, { httpOnly: true, sameSite: "lax", path: "/" });
  }
  const params = new URLSearchParams({ q: query });
  try {
    await searchWithSession(query, session);
  } catch (error) {
    params.set("status", error instanceof DemoLimit ? "limit" : "unavailable");
  }
  redirect(`/results?${params}`);
}
