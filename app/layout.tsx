import type { Metadata } from "next";
import { Geist } from "next/font/google";
import "./globals.css";

const geist = Geist({ variable: "--font-geist", subsets: ["latin", "latin-ext"] });

export const metadata: Metadata = {
  title: "Hunt&Cook recipe assistant",
  description: "Recipes, shopping lists and safe cooking temperatures for game meat.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geist.variable} antialiased`}>
      <body className="flex h-dvh flex-col">
        {children}
        <footer className="shrink-0 border-t border-border bg-card px-4 py-1.5 text-center text-xs text-muted-foreground">
          © 2026 Hunt&amp;Cook. Built with Claude Code
        </footer>
      </body>
    </html>
  );
}
