import type { Metadata } from "next";
import { Suspense } from "react";
import { PlayView } from "@/components/play-view";
import { Loading } from "@/components/store-gate";

export const metadata: Metadata = { title: "Oynat" };

export default function Page() {
  return (
    <Suspense fallback={<Loading />}>
      <PlayView />
    </Suspense>
  );
}
