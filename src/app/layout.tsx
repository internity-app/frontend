import type { Metadata } from "next";
import { Public_Sans, IBM_Plex_Mono } from "next/font/google";
import { AuthProvider } from "@/context/AuthContext";
import { LayoutProvider } from "@/context/LayoutContext";
import QueryProvider from "@/providers/QueryProvider";
import LoadingScreen from "@/components/ui/LoadingScreen";
import GlobalToastManager from "@/components/ui/GlobalToastManager";
import "./globals.css";

const publicSans = Public_Sans({
  variable: "--font-public-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const ibmPlexMono = IBM_Plex_Mono({
  variable: "--font-ibm-plex-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
});

export const metadata: Metadata = {
  title: "Internity App - Portal Jurnal PKL",
  description: "Sistem Informasi & Digitalisasi Jurnal PKL Terintegrasi",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      className={`${publicSans.variable} ${ibmPlexMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-bg font-sans">
        <QueryProvider>
          <AuthProvider>
            <LayoutProvider>
              <LoadingScreen />
              <GlobalToastManager />
              {children}
            </LayoutProvider>
          </AuthProvider>
        </QueryProvider>
      </body>
    </html>
  );
}
