import { existsSync } from "node:fs";
import { searchSocialVideosWithRaw } from "../src/lib/oriane";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");

const query = process.argv.slice(2).join(" ");

searchSocialVideosWithRaw(query, { limit: 1 })
  .then(({ raw, items }) => {
    console.log(JSON.stringify({ raw, items }, null, 2));
  })
  .catch((error: unknown) => {
    console.error(
      error instanceof Error ? error.message : "Oriane probe failed.",
    );
    process.exitCode = 1;
  });
