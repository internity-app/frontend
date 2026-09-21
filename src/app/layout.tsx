import type { Metadata } from "next";
import { Lexend } from "next/font/google";
import AuthInitializer from "@/components/auth/AuthInitializer";
import QueryProvider from "@/providers/QueryProvider";
import LoadingScreen from "@/components/ui/LoadingScreen";
import GlobalToastManager from "@/components/ui/GlobalToastManager";
import "./globals.css";

const lexend = Lexend({
  variable: "--font-lexend",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700", "800"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Internity Web Portal",
  description: "Sistem Informasi & Digitalisasi Jurnal PKL Terintegrasi",
  icons: {
    icon: "/InternityLogoWhiteBG.svg",
    shortcut: "/InternityLogoWhiteBG.svg",
    apple: "/InternityLogoWhiteBG.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      className={`${lexend.variable} h-full antialiased scroll-smooth`}
      data-scroll-behavior="smooth"
    >
      <body className="min-h-full flex flex-col bg-slate-50 font-sans">
        <QueryProvider>
          <AuthInitializer />
          <LoadingScreen />
          <GlobalToastManager />
          {children}
        </QueryProvider>
      </body>
    </html>
  );
}
