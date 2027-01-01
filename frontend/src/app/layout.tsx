import type { Metadata } from "next";
import { AuthProvider } from "@/components/AuthProvider";
import "./globals.css";

export const metadata: Metadata = {
  title: "ResumePro AI — Resume Builder, ATS Analyzer & Job Matcher",
  description: "Open-source self-hosted AI-powered Resume Builder, ATS Score Analyzer & Job Matcher.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
