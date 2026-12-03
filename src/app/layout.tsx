import type { Metadata } from "next";
import "./globals.css";
import { CareerOpsProvider } from "@/components/providers/career-ops-provider";

export const metadata: Metadata = {
  title: "Career Ops — Your future. One step ahead.",
  description:
    "Context-aware AI Career Operating System helping Class 10, school, and college learners move from uncertainty to calm, verifiable career clarity."
};

const THEME_INIT_SCRIPT = `
(function() {
  try {
    var saved = localStorage.getItem('career-ops-theme');
    if (saved === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  } catch (e) {}
})();
`;

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="font-sans min-h-screen bg-background text-foreground antialiased">
        <CareerOpsProvider>{children}</CareerOpsProvider>
      </body>
    </html>
  );
}
