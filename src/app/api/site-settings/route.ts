import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdminApi } from "@/lib/api-auth";

/** GET /api/site-settings — public (non-sensitive config). */
export async function GET() {
  const settings =
    (await db.siteSetting.findUnique({ where: { id: "singleton" } })) ??
    (await db.siteSetting.create({ data: { id: "singleton" } }));

  return NextResponse.json({
    settings: {
      siteName: settings.siteName,
      tagline: settings.tagline,
      logo: settings.logo,
      description: settings.description,
      pinterest: settings.pinterest,
      xUrl: settings.xUrl,
      facebook: settings.facebook,
      contactEmail: settings.contactEmail,
      googleVerification: settings.googleVerification,
      defaultDirectLink: settings.defaultDirectLink,
      jobsReferralUrl: settings.jobsReferralUrl,
    },
  });
}

/** PUT /api/site-settings — admin update. */
export async function PUT(req: NextRequest) {
  const admin = await requireAdminApi();
  if (!admin.ok) return admin.response;
  const body = await req.json();

  const existing =
    (await db.siteSetting.findUnique({ where: { id: "singleton" } })) ??
    (await db.siteSetting.create({ data: { id: "singleton" } }));

  const updated = await db.siteSetting.update({
    where: { id: "singleton" },
    data: {
      siteName: body.siteName ?? existing.siteName,
      tagline: body.tagline ?? existing.tagline,
      logo: body.logo ?? existing.logo,
      description: body.description ?? existing.description,
      pinterest: body.pinterest ?? existing.pinterest,
      xUrl: body.xUrl ?? existing.xUrl,
      facebook: body.facebook ?? existing.facebook,
      contactEmail: body.contactEmail ?? existing.contactEmail,
      googleVerification: body.googleVerification ?? existing.googleVerification,
      defaultDirectLink: body.defaultDirectLink ?? existing.defaultDirectLink,
      jobsReferralUrl: body.jobsReferralUrl ?? existing.jobsReferralUrl,
    },
    // Never return the row wholesale — it contains secrets (adsterraApiKey).
    select: { id: true, updatedAt: true },
  });

  return NextResponse.json({ ok: true });
}
