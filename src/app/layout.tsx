import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { SyncRunner } from "@/components/sync";
import { ThemeScript } from "@/components/theme";
import { APP_NAME } from "@/lib/site";
import "./globals.css";

// Türkçe harfler (ğ, ş, ı, İ) latin-ext içinde.
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin", "latin-ext"],
});

export const metadata: Metadata = {
  title: { default: APP_NAME, template: `%s · ${APP_NAME}` },
  description: "Önü ve arkası olan kartlarla ezber yap.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="tr"
      data-theme="light"
      className={`${inter.variable} h-full antialiased`}
      // ThemeScript data-theme değerini React'ten önce değiştirebilir.
      suppressHydrationWarning
    >
      <head>
        <ThemeScript />
      </head>
      <body className="flex min-h-full flex-col font-sans">
        {children}
        <SyncRunner />
      </body>
    </html>
  );
}
