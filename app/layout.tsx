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
        <footer className="mt-10 bg-pine-deep text-white/80">
          <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr]">
            <div>
              <p className="text-2xl font-bold text-white" style={{ fontFamily: "var(--font-display)" }}>Heal Talk</p>
              <p className="mt-3 max-w-sm">Online sessions with licensed psychologists across Turkey, in Turkish and English.</p>
              <p className="mt-5 max-w-sm rounded-xl bg-white/10 p-4 text-[0.95rem]">
                Heal Talk is not an emergency service. If you or someone else is in danger, call{" "}
                <a className="font-bold text-dawn underline" href="tel:112">112</a> now.
              </p>
            </div>
            <nav aria-label="For patients" className="space-y-2">
              <p className="font-bold text-white">For patients</p>
              <Link className="block hover:text-white" href="/psychologists">Find a psychologist</Link>
              <Link className="block hover:text-white" href="/register">Create an account</Link>
              <Link className="block hover:text-white" href="/help">Get help now</Link>
            </nav>
            <nav aria-label="About Heal Talk" className="space-y-2">
              <p className="font-bold text-white">Heal Talk</p>
              <Link className="block hover:text-white" href="/register?as=psychologist">Apply as a psychologist</Link>
              <Link className="block hover:text-white" href="/privacy">Privacy and your data</Link>
              <a className="block hover:text-white" href="https://github.com/Abdulkadir-252/heal-talk">Source code</a>
            </nav>
          </div>
          <div className="border-t border-white/10">
            <p className="mx-auto max-w-6xl px-4 py-5 text-sm text-white/55 sm:px-6">Photos and video from Pexels, used under the Pexels licence.</p>
          </div>
        </footer>
        <GuideWidget />
      </body>
    </html>
  );
}
