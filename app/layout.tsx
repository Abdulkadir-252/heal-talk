import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Atkinson_Hyperlegible, Bricolage_Grotesque } from "next/font/google";
import Link from "next/link";
import { GuideWidget } from "@/components/GuideWidget.tsx";
import { Nav } from "@/components/Nav.tsx";
import "./globals.css";

const body = Atkinson_Hyperlegible({ subsets: ["latin", "latin-ext"], weight: ["400", "700"], variable: "--font-body" });
const display = Bricolage_Grotesque({ subsets: ["latin", "latin-ext"], weight: ["500", "700"], variable: "--font-display" });

export const metadata: Metadata = {
  title: { default: "Heal Talk: online therapy with licensed psychologists", template: "%s | Heal Talk" },
  description: "Find a psychologist, book a 50-minute session, message them between sessions and meet by secure video.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${body.variable} ${display.variable}`}>
      <body>
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-50 focus:rounded focus:bg-white focus:px-3 focus:py-2">Skip to content</a>
        <Nav />
        <main id="main" className="mx-auto w-full max-w-6xl px-4 pb-16 pt-6 sm:px-6">{children}</main>
        <footer className="border-t border-line">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-6 text-sm text-muted sm:px-6">
            <p>Heal Talk is not an emergency service. In danger now? Call <a className="font-bold text-alert underline" href="tel:112">112</a>.</p>
            <nav className="flex gap-4">
              <Link className="underline" href="/help">Get help now</Link>
              <Link className="underline" href="/privacy">Privacy</Link>
              <a className="underline" href="https://github.com/Abdulkadir-252/heal-talk">Source code</a>
            </nav>
          </div>
        </footer>
        <GuideWidget />
      </body>
    </html>
  );
}
