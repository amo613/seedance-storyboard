import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SeedDance Studio",
  description: "AI Video Generation powered by ByteDance SeedDance 2.0",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-[#0a0a0f] text-slate-200 antialiased">
        {children}
      </body>
    </html>
  );
}
