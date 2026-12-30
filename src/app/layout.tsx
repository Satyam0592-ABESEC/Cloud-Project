import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Suspense } from "react";
import { Navbar } from "@/components/Navbar";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "CloudWise — ABES Cloud Service-Model & Cost Advisor",
  description:
    "Cloud service-model and cost advisor web app for ABES Engineering College (Problem 2).",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-slate-50 text-slate-900">
        <Suspense
          fallback={
            <div className="no-print h-16 border-b border-slate-200 bg-white" />
          }
        >
          <Navbar />
        </Suspense>
        <main className="flex-1">{children}</main>
        <footer className="no-print mt-12 border-t border-slate-200 bg-white">
          <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-5 text-xs text-slate-500 sm:flex-row sm:px-6 lg:px-8">
            <span>
              CloudWise · ABES Engineering College · Cloud Service-Model &amp; Cost Advisor (Problem 2)
            </span>
            <span>All estimates computed in INR (₹) from a single rate-card config.</span>
          </div>
        </footer>
      </body>
    </html>
  );
}
