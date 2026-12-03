import type { Metadata } from "next";
import "./globals.css";
import { CareerOpsProvider } from "@/components/providers/career-ops-provider";

export const metadata: Metadata = {
  title: "Career Ops — Your future. One step ahead.",
  description:
    "Personal AI Career Operating System transforming student uncertainty into personalised, adaptive, and verifiable career journeys."
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <body className="font-sans min-h-screen bg-background text-foreground antialiased">
        <CareerOpsProvider>{children}</CareerOpsProvider>
      </body>
    </html>
  );
}
