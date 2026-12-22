import Link from "next/link";
import { getSessionUser } from "@/lib/auth.ts";
import { LiveRefresh } from "./LiveRefresh.tsx";
import { LogoutButton } from "./LogoutButton.tsx";
import { NotificationBell } from "./NotificationBell.tsx";

export async function Nav() {
  const user = await getSessionUser();
  const links: [string, string][] = !user
    ? [["/psychologists", "Find a psychologist"], ["/#how", "How it works"], ["/register?as=psychologist", "For psychologists"], ["/help", "Get help now"]]
    : user.role === "ADMIN"
      ? [["/admin", "Overview"], ["/admin/appointments", "All appointments"], ["/psychologists", "Psychologists"]]
      : user.role === "PSYCHOLOGIST"
        ? [["/dashboard", "Today"], ["/appointments", "Schedule"], ["/messages", "Messages"], ["/settings", "Profile and hours"]]
        : [["/dashboard", "Home"], ["/psychologists", "Find a psychologist"], ["/appointments", "Sessions"], ["/messages", "Messages"], ["/assistant", "Assistant"], ["/settings", "Profile"]];

  return (
    <header className="z-30 md:sticky md:top-0 border-b border-line/70 bg-paper/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-7 gap-y-2 px-4 py-3.5 sm:px-6">
        <Link href={user ? (user.role === "ADMIN" ? "/admin" : "/dashboard") : "/"} className="flex items-center gap-2 text-xl font-bold text-pine" style={{ fontFamily: "var(--font-display)" }}>
          <svg width="26" height="26" viewBox="0 0 32 32" aria-hidden="true">
            <path d="M4 8a5 5 0 0 1 5-5h14a5 5 0 0 1 5 5v9a5 5 0 0 1-5 5h-7l-6 6v-6H9a5 5 0 0 1-5-5z" fill="#24574c" />
            <path d="M16 17.5s-5-2.9-5-6.1A2.6 2.6 0 0 1 16 10a2.6 2.6 0 0 1 5 1.4c0 3.2-5 6.1-5 6.1z" fill="#ece8fb" />
          </svg>
          Heal Talk
        </Link>
        <nav aria-label="Main" className="order-last -mx-4 flex w-[calc(100%+2rem)] gap-x-5 overflow-x-auto whitespace-nowrap px-4 pb-1 text-[0.95rem] md:order-none md:mx-0 md:w-auto md:flex-1 md:flex-wrap md:overflow-visible md:px-0 md:pb-0">
          {links.map(([href, label]) => (
            <Link key={href} href={href} className="text-ink/80 transition-colors hover:text-pine">{label}</Link>
          ))}
        </nav>
        {user ? (
          <div className="ml-auto flex items-center gap-3 text-sm md:ml-0">
            <NotificationBell />
            <Link href="/settings" className="text-muted hover:text-pine hover:underline">{user.name}</Link>
            <LogoutButton />
            <LiveRefresh />
          </div>
        ) : (
          <div className="ml-auto flex gap-2 md:ml-0">
            <Link href="/login" className="btn-quiet px-4 py-2 text-[0.95rem] sm:px-5 sm:py-2.5">Sign in</Link>
            <Link href="/register" className="btn px-4 py-2 text-[0.95rem] sm:px-5 sm:py-2.5">Create account</Link>
          </div>
        )}
      </div>
    </header>
  );
}
