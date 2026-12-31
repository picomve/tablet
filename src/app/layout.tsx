import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { DEFAULT_PALETTE, paletteScript } from "@/lib/palette";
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

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fffefb" },
    { media: "(prefers-color-scheme: dark)", color: "#1b2521" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="tr"
      data-palette={DEFAULT_PALETTE}
      className={`${inter.variable} h-full antialiased`}
      // Aşağıdaki betik data-palette değerini React'ten önce değiştirebilir.
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: paletteScript }} />
      </head>
      <body className="flex min-h-full flex-col font-sans">{children}</body>
    </html>
  );
}
