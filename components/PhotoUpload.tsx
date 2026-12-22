"use client";
import { useRef, useState } from "react";
import { Avatar } from "./PsychCard.tsx";

const SIZE = 480;

/** Crops the picked image to a centred square and shrinks it in the browser, so uploads stay small. */
async function prepare(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const side = Math.min(bitmap.width, bitmap.height);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = SIZE;
  canvas.getContext("2d")!.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, SIZE, SIZE);
  bitmap.close();
  const encode = (type: string) => new Promise<Blob | null>((ok) => canvas.toBlob(ok, type, 0.85));
  // Some browsers can't encode WebP and silently return PNG; JPEG keeps those uploads small.
  const webp = await encode("image/webp");
  const blob = webp?.type === "image/webp" ? webp : await encode("image/jpeg");
  if (!blob) throw new Error("This photo couldn't be read. Please try another one.");
  return blob;
}

/** A psychologist's profile photo, shown on their card and public profile. */
export function PhotoUpload({ name, initialUrl, readOnly }: { name: string; initialUrl: string | null; readOnly: boolean }) {
  const [url, setUrl] = useState(initialUrl);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const input = useRef<HTMLInputElement>(null);

  async function upload(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    setMsg(null);
    try {
      const body = new FormData();
      body.append("photo", await prepare(file), "photo");
      const res = await fetch("/api/me/photo", { method: "PUT", body });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "The photo couldn't be saved.");
      setUrl(data.url);
      setMsg({ ok: true, text: "Photo saved. It now appears on your public profile." });
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message });
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }

  async function remove() {
    setBusy(true);
    setMsg(null);
    const res = await fetch("/api/me/photo", { method: "DELETE" });
    setBusy(false);
    if (res.ok) { setUrl(null); setMsg({ ok: true, text: "Photo removed." }); }
    else setMsg({ ok: false, text: (await res.json().catch(() => ({}))).error ?? "The photo couldn't be removed." });
  }

  return (
    <div className="flex flex-wrap items-center gap-5">
      <Avatar name={name} size={96} src={url} />
      <div className="space-y-2">
        <p className="text-muted">A clear, friendly photo of your face helps patients feel at ease before the first session.</p>
        {!readOnly && (
          <div className="flex flex-wrap gap-2">
            <label className={`btn cursor-pointer ${busy ? "pointer-events-none opacity-50" : ""}`}>
              {url ? "Change photo" : "Add a photo"}
              <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" disabled={busy} onChange={(e) => upload(e.target.files?.[0])} />
            </label>
            {url && <button type="button" className="btn-quiet" disabled={busy} onClick={remove}>Remove photo</button>}
          </div>
        )}
        {msg && <p className={msg.ok ? "ok" : "error"} role={msg.ok ? "status" : "alert"}>{msg.text}</p>}
      </div>
    </div>
  );
}
