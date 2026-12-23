import type { Metadata } from "next";
import { connection } from "next/server";

import { FinalResultsPage } from "@/components/final-results-page";
import { readPublicFinalResults } from "@/server/final-results";

export const metadata: Metadata = {
  title: "Final results",
  description: "Champion, runner-up, third place, and the two 4th-place teams for Attacker 2027.",
};

export default async function Page() {
  await connection();
  const results = process.env.DATABASE_URL ? await readPublicFinalResults() : null;
  return <FinalResultsPage results={results} />;
}
