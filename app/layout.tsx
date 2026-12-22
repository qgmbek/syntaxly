import type { Metadata } from "next";
import { Space_Grotesk, Oxanium, Genos, Sansation } from "next/font/google";

import CookieConsent from "./components/Cookieconsent'/page";
import ThemeScript from "./components/ThemeScript";
import "./globals.css";
import "remixicon/fonts/remixicon.css";

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  display: "swap",
  variable: "--font-space-grotesk",
});

const oxanium = Oxanium({
  subsets: ["latin"],
  weight: ["200", "300", "400", "500", "600", "700", "800"],
  display: "swap",
  variable: "--font-oxanium",
});

const genos = Genos({
  subsets: ["latin"],
  weight: ["100", "200", "300", "400", "500", "600", "700", "800", "900"],
  display: "swap",
  variable: "--font-genos",
});

const sansation = Sansation({
  subsets: ["latin"],
  weight: ["300", "400", "700"],
  display: "swap",
  variable: "--font-sansation",
});

export const metadata: Metadata = {
  title: "Syntaxly",
  description: "Quick look at syntaxes.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`
        ${spaceGrotesk.variable}
        ${oxanium.variable}
        ${genos.variable}
        ${sansation.variable}
      `}
    >
      <head>
        <link rel="stylesheet" href="/brand-fonts/fonts.css" />
      </head>
      <body>
        <CookieConsent />
        <ThemeScript />
        {children}
      </body>
    </html>
  );
}
