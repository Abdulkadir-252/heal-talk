"use client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { getSocket } from "@/lib/socket-client.ts";

/** Refreshes server-rendered data when something changes for this user (a booking, a new message). */
export function LiveRefresh() {
  const router = useRouter();
  useEffect(() => {
    const s = getSocket();
    const refresh = () => router.refresh();
    s.on("appointments:changed", refresh);
    s.on("inbox:new", refresh);
    return () => {
      s.off("appointments:changed", refresh);
      s.off("inbox:new", refresh);
    };
  }, [router]);
  return null;
}
