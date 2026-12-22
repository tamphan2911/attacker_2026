import type { Metadata } from "next";

import { OrganizerPage } from "@/components/organizer-page";

export const metadata: Metadata = {
  title: "Past seasons",
  description: "Explore past Attacker seasons, finalist projects, awards and photos from the competition.",
};

export default function Page() {
  return <OrganizerPage />;
}
