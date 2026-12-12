import type { Metadata } from "next";
import Link from "next/link";
import { ReceiptText } from "lucide-react";
import { ThemeProvider } from "next-themes";
import { ThemeToggle } from "@/components/theme-toggle";
import { ShortlistLink } from "@/components/shortlist";
import "./globals.css";

export const metadata: Metadata = {
  title: "Receipts — Dubai, with proof",
  description: "Find Dubai spots backed by real social clips and creator receipts.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-screen antialiased">
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
          <header className="receipt-header">
            <div className="receipt-shell header-row">
              <Link href="/" className="receipt-brand"><span><ReceiptText size={19} aria-hidden /></span>receipts<span className="brand-dot">.</span></Link>
              <span className="header-edition">DUBAI FOOD INDEX</span>
              <div className="header-actions"><ShortlistLink /><ThemeToggle /></div>
            </div>
          </header>
          <main className="receipt-shell">{children}</main>
        </ThemeProvider>
      </body>
    </html>
  );
}
