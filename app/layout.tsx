import type { Metadata, Viewport } from "next";
import { Geist_Mono, Inter, Space_Grotesk } from "next/font/google";
import "./globals.css";

const inter = Inter({
  variable: "--font-ui-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-ui-mono",
  subsets: ["latin"],
});

const spaceGrotesk = Space_Grotesk({
  variable: "--font-display-face",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

export const viewport: Viewport = {
  themeColor: "#E50920",
};

export const metadata: Metadata = {
  title: {
    default: "Marvel Atlas — Explore the Marvel Universe",
    template: "%s · Marvel Atlas",
  },
  description:
    "Characters. Stories. Timelines. Unofficial fan-made open-canvas explorer of the Marvel Cinematic Universe with a spoiler-safe AI guide.",
  manifest: "/web/site.webmanifest",
  icons: {
    icon: [
      { url: "/icons/favicon.ico", sizes: "any" },
      { url: "/icons/atlas-icon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/icons/atlas-icon-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: [
      { url: "/icons/atlas-icon-180.png", sizes: "180x180", type: "image/png" },
    ],
  },
  openGraph: {
    title: "Marvel Atlas — Explore the Marvel Universe",
    description:
      "Characters. Stories. Timelines. Interactive open-canvas explorer of the Marvel Cinematic Universe.",
    images: [
      {
        url: "/social/opengraph-1200x630.jpg",
        width: 1200,
        height: 630,
        alt: "Marvel Atlas — Explore the Marvel Universe",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Marvel Atlas — Explore the Marvel Universe",
    description:
      "Characters. Stories. Timelines. Interactive open-canvas explorer of the Marvel Cinematic Universe.",
    images: ["/social/twitter-x-1200x600.jpg"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${inter.variable} ${geistMono.variable} ${spaceGrotesk.variable} antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
