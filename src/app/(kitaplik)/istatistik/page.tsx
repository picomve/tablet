import type { Metadata } from "next";
import { Suspense } from "react";
import { StatsView } from "@/components/stats-view";
import { Loading } from "@/components/store-gate";

export const metadata: Metadata = { title: "İstatistikler" };

export default function Page() {
  return (
    <Suspense fallback={<Loading />}>
      <StatsView />
    </Suspense>
  );
}
