import type { Metadata } from "next";
import { JoinView } from "@/components/join-view";

export const metadata: Metadata = {
  title: "Eşitle",
  robots: { index: false },
};

export default function Page() {
  return <JoinView />;
}
