import { getSessionUser } from "@/lib/auth.ts";
import { prisma } from "@/lib/db.ts";
import { HttpError, route } from "@/lib/http.ts";

// Serves a psychologist's photo. Public once they're approved (it's on their public profile);
// before that, only they and the admin can see it.
export const GET = route(async (_req: Request, ctx: { params: Promise<{ userId: string }> }) => {
  const { userId } = await ctx.params;
  const photo = await prisma.profilePhoto.findUnique({
    where: { userId },
    include: { profile: { select: { verification: true, user: { select: { status: true } } } } },
  });
  if (!photo) throw new HttpError(404, "No photo.");
  const isPublic = photo.profile.verification === "APPROVED" && photo.profile.user.status === "ACTIVE";
  if (!isPublic) {
    const me = await getSessionUser();
    if (!me || (me.id !== userId && me.role !== "ADMIN")) throw new HttpError(404, "No photo.");
  }
  return new Response(Buffer.from(photo.data), {
    headers: {
      "content-type": photo.type,
      "x-content-type-options": "nosniff",
      "content-security-policy": "default-src 'none'",
      // The URL carries ?v=<last change>, so a public photo can be cached for good.
      "cache-control": isPublic ? "public, max-age=31536000, immutable" : "private, no-store",
    },
  });
});
