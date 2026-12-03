import type { Metadata } from "next";
import "./globals.css";
import { I18nProvider } from '../lib/i18n/provider';

export const metadata: Metadata = {
  title: "Nuccia Tende — Configuratore dimostrativo",
  description: "Configura pergole, tende e schermature su misura e scarica un preventivo dimostrativo.",
  icons: {
    icon: "/favicon.png",
    shortcut: "/favicon.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="it">
      <body className="antialiased"><I18nProvider>{children}</I18nProvider></body>
    </html>
  );
}
