import { categories } from "../src/lib/receipt-model";
import { categorySnapshot, creditCap, readLedger } from "../src/lib/receipts";
import { loadEnvFile } from "node:process";

try {
  loadEnvFile(".env.local");
} catch (error) {
  if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
}

async function main() {
  const before = await readLedger();
  for (const category of categories) {
    const { receipts } = await categorySnapshot(category);
    console.log(`${category}: ${receipts.length} eligible · ${receipts.map((receipt) => `${receipt.name} (${receipt.clips.length})`).join(", ")}`);
  }
  const after = await readLedger();
  console.log(`${after.spent - before.spent} Oriane credits used; ${after.requests - before.requests} requests; ledger ${after.spent}/${creditCap}`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : "Prewarm failed.");
  process.exitCode = 1;
});
