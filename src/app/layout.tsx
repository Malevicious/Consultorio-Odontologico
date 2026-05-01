import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Sidebar from "@/components/Sidebar";
import ProfesionalSelector from "@/components/ProfesionalSelector";
import GlobalSearch from "@/components/GlobalSearch";
import { getProfesionalActivo } from "@/lib/profesional";
import { ToastProvider } from "@/context/toast";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Consultorio Odontológico",
  description: "Sistema de gestión para consultorio odontológico",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const profesionalId = await getProfesionalActivo();

  return (
    <html lang="es">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <Sidebar />
        <GlobalSearch />
        <ToastProvider>
          <main className="md:ml-64 min-h-screen p-4 md:p-6">
            <div className="flex justify-end mb-4 pt-10 md:pt-0">
              <ProfesionalSelector profesionalIdActivo={profesionalId} />
            </div>
            {children}
          </main>
        </ToastProvider>
      </body>
    </html>
  );
}
