import { AppHeader } from "@/components/app-header";

/** Üst bar oynatma ekranında yok; orada dikkat dağıtmasın. */
export default function LibraryLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <AppHeader />
      {children}
    </>
  );
}
