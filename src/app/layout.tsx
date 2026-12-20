import type { Metadata } from "next";
import { Inter_Tight } from "next/font/google";
import "./globals.css";

const interTight = Inter_Tight({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-nd",
  display: "swap",
});

export const metadata: Metadata = {
  title: "VeriDue — Unforgeable digital receipts for universities",
  description:
    "Replace paper faculty dues, departmental dues, and class-rep handout slips with QR-verified digital receipts checked online in seconds.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={interTight.variable}>
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
