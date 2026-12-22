import type { Metadata } from "next";
import {
  Alfa_Slab_One,
  Caveat,
  Dosis,
  Fraunces,
  Genos,
  Instrument_Serif,
  Inter,
  JetBrains_Mono,
  Jost,
  Outfit,
  Overpass,
  Oxanium,
  Plus_Jakarta_Sans,
  Sansation,
  Space_Grotesk,
} from "next/font/google";

import CookieConsent from "./components/Cookieconsent'/page";
import ThemeScript from "./components/ThemeScript";
import "./globals.css";
import "remixicon/fonts/remixicon.css";

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  display: "swap",
  preload: false,
  variable: "--font-space-grotesk",
});

const oxanium = Oxanium({
  subsets: ["latin"],
  weight: ["200", "300", "400", "500", "600", "700", "800"],
  display: "swap",
  preload: false,
  variable: "--font-oxanium",
});

const genos = Genos({
  subsets: ["latin"],
  weight: ["100", "200", "300", "400", "500", "600", "700", "800", "900"],
  display: "swap",
  preload: false,
  variable: "--font-genos",
});

const sansation = Sansation({
  subsets: ["latin"],
  weight: ["300", "400", "700"],
  display: "swap",
  preload: false,
  variable: "--font-sansation",
});

const caveat = Caveat({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
  preload: false,
  variable: "--font-caveat",
});

const instrumentSerif = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  display: "swap",
  preload: false,
  variable: "--font-instrument-serif",
});

const alfaSlabOne = Alfa_Slab_One({
  subsets: ["latin"],
  weight: "400",
  display: "swap",
  preload: false,
  variable: "--font-alfa-slab-one",
});

const jost = Jost({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  display: "swap",
  preload: false,
  variable: "--font-jost",
});

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  display: "swap",
  preload: false,
  variable: "--font-jakarta",
});

const outfit = Outfit({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  display: "swap",
  preload: false,
  variable: "--font-outfit",
});

const dosis = Dosis({
  subsets: ["latin"],
  weight: ["600", "700"],
  display: "swap",
  preload: false,
  variable: "--font-dosis",
});

const overpass = Overpass({
  subsets: ["latin"],
  weight: ["600", "700"],
  display: "swap",
  preload: false,
  variable: "--font-overpass",
});

const inter = Inter({
  subsets: ["latin"],
  weight: ["600", "700"],
  display: "swap",
  preload: false,
  variable: "--font-inter",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
  preload: false,
  variable: "--font-jetbrains-mono",
});

const fraunces = Fraunces({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  display: "swap",
  preload: false,
  variable: "--font-fraunces",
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
        ${caveat.variable}
        ${instrumentSerif.variable}
        ${alfaSlabOne.variable}
        ${jost.variable}
        ${plusJakartaSans.variable}
        ${outfit.variable}
        ${dosis.variable}
        ${overpass.variable}
        ${inter.variable}
        ${jetbrainsMono.variable}
        ${fraunces.variable}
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
