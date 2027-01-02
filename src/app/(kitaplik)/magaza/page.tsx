import type { Metadata } from "next";
import { ShopView } from "@/components/shop-view";

export const metadata: Metadata = { title: "Mağaza" };

export default function Page() {
  return <ShopView />;
}
