import type { Metadata } from "next";
import { Amiri_Quran, Inter, Noto_Naskh_Arabic, Noto_Nastaliq_Urdu } from "next/font/google";
import RootShell from "@/components/layout/RootShell";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const amiriQuran = Amiri_Quran({
  weight: "400",
  subsets: ["arabic"],
  variable: "--font-quran",
  display: "swap",
});

const notoNaskhArabic = Noto_Naskh_Arabic({
  weight: ["400", "500", "600", "700"],
  subsets: ["arabic"],
  variable: "--font-arabic",
  display: "swap",
});

const notoNastaliqUrdu = Noto_Nastaliq_Urdu({
  subsets: ["arabic"],
  variable: "--font-urdu",
  display: "swap",
  weight: ["400", "700"],
});

export const metadata: Metadata = {
  title: "Tadabbur — Deep Quran Reflection",
  description: "Deep reflection and study of the Holy Quran through tadabbur, journaling, and community.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="ar"
      dir="ltr"
      className={`${inter.variable} ${amiriQuran.variable} ${notoNaskhArabic.variable} ${notoNastaliqUrdu.variable}`}
    >
      <body className="font-sans antialiased bg-cream text-navy min-h-screen">
        <RootShell>{children}</RootShell>
      </body>
    </html>
  );
}
