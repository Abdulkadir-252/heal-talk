import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth.ts";
import { prisma } from "@/lib/db.ts";
import { HttpError, route } from "@/lib/http.ts";
import { MAX_PHOTO_BYTES, photoUrl, sniffImage } from "@/lib/photo.ts";

// A psychologist's own profile photo: upload (multipart field "photo") or remove.
export const PUT = route(async (req: Request) => {
  const me = await requireUser("PSYCHOLOGIST");
  if (me.isDemo) throw new HttpError(403, "Demo accounts are read-only. Create your own account to add a photo.");
  const length = Number(req.headers.get("content-length") ?? 0);
  if (length > MAX_PHOTO_BYTES + 10_000) throw new HttpError(413, "That photo is too large. Please choose a smaller one.");
  const form = await req.formData().catch(() => null);
  const file = form?.get("photo");
  if (!(file instanceof Blob) || file.size === 0) throw new HttpError(400, "Choose a photo to upload.");
  if (file.size > MAX_PHOTO_BYTES) throw new HttpError(413, "That photo is too large. Please choose a smaller one.");
  const data = new Uint8Array(await file.arrayBuffer());
  const type = sniffImage(data);
  if (!type) throw new HttpError(415, "Please upload a JPEG, PNG or WebP photo.");
  const now = new Date();
  await prisma.$transaction([
    prisma.profilePhoto.upsert({ where: { userId: me.id }, create: { userId: me.id, data, type }, update: { data, type } }),
    prisma.psychologistProfile.update({ where: { userId: me.id }, data: { photoUpdatedAt: now } }),
  ]);
  return NextResponse.json({ ok: true, url: photoUrl(me.id, now) });
});

export const DELETE = route(async () => {
  const me = await requireUser("PSYCHOLOGIST");
  if (me.isDemo) throw new HttpError(403, "Demo accounts are read-only.");
  await prisma.$transaction([
    prisma.profilePhoto.deleteMany({ where: { userId: me.id } }),
    prisma.psychologistProfile.update({ where: { userId: me.id }, data: { photoUpdatedAt: null } }),
  ]);
  return NextResponse.json({ ok: true });
});
