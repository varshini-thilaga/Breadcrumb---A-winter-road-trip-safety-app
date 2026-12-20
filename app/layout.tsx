import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import "./globals.css";
import { BreadcrumbProvider } from "@/components/BreadcrumbProvider";
import { AppShell } from "@/components/AppShell";

export const metadata: Metadata = {
  title: "Breadcrumb — Winter Road-Trip Safety",
  description:
    "Plain-language winter road-trip safety app with offline Stranded Mode and Rescue Packet.",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Breadcrumb",
  },
  icons: {
    icon: "/icon-192.svg",
    apple: "/icon-192.svg",
  },
};

export const viewport: Viewport = {
  themeColor: "#0284c7",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased" suppressHydrationWarning>
      <body className="min-h-full flex flex-col">
        <BreadcrumbProvider>
          <Suspense fallback={<div className="min-h-screen bg-sky-50 dark:bg-slate-950" />}>
            <AppShell>{children}</AppShell>
          </Suspense>
        </BreadcrumbProvider>
      </body>
    </html>
  );
}
