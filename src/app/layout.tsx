import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { InstallRunner } from "@/components/install";
import { ReminderRunner } from "@/components/reminder";
import { SyncRunner } from "@/components/sync";
import { ThemeScript } from "@/components/theme";
import { APP_DESCRIPTION, APP_NAME } from "@/lib/site";
import { BROWSER_COLORS } from "@/lib/theme";
import "./globals.css";

// Türkçe harfler (ğ, ş, ı, İ) latin-ext içinde.
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin", "latin-ext"],
});

export const metadata: Metadata = {
  title: { default: APP_NAME, template: `%s · ${APP_NAME}` },
  description: APP_DESCRIPTION,
  // iOS ana ekranındaki ad.
  appleWebApp: { title: APP_NAME },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: BROWSER_COLORS.light },
    { media: "(prefers-color-scheme: dark)", color: BROWSER_COLORS.dark },
  ],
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
        <InstallRunner />
        <ReminderRunner />
      </body>
    </html>
  );
}
