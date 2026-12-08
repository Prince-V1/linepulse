import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, IBM_Plex_Mono } from "next/font/google";
import { Toaster } from "sonner";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
  display: "swap",
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "LinePulse — Every Machine. Every Minute. Under Control.",
    template: "%s | LinePulse",
  },
  description:
    "Smart Factory Operations & Maintenance Management Platform (CMMS) connecting operators, technicians, supervisors, and factory owners.",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "LinePulse",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  viewportFit: "cover",
  themeColor: "#171A1D",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${jakarta.variable} ${ibmPlexMono.variable}`}>
      <body className="min-h-screen bg-[#F5F6F4] text-[#171A1D] antialiased">
        {children}
        <Toaster
          position="top-right"
          richColors
          closeButton
          toastOptions={{
            style: {
              borderRadius: "6px",
              border: "1px solid #D8DDE2",
            },
          }}
        />
      </body>
    </html>
  );
}
