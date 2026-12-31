import type { Metadata } from "next";
import { Suspense } from "react";
import { GroupView } from "@/components/group-view";
import { Loading } from "@/components/store-gate";

export const metadata: Metadata = { title: "Grup" };

export default function Page() {
  return (
    <Suspense fallback={<Loading />}>
      <GroupView />
    </Suspense>
  );
}
