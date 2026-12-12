import { resetSessionCounter } from "../src/lib/receipts";

resetSessionCounter(process.argv[2] ?? "").then((before) => {
  console.log(`Session live lookups: ${before} → 0`);
}).catch((error) => {
  console.error(error instanceof Error ? error.message : "Could not reset session.");
  process.exitCode = 1;
});
