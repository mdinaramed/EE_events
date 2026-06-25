import { NextResponse } from "next/server";
import { getDriveClient, checkFolderAccess } from "@/lib/google-drive";

export const runtime = "nodejs";

// Simple security guard: debug endpoint only works in non-production
// OR when ALLOW_DEBUG=true is explicitly set
function isDebugAllowed(): boolean {
  return process.env.NODE_ENV !== "production" || process.env.ALLOW_DEBUG === "true";
}

export async function GET() {
  if (!isDebugAllowed()) {
    return NextResponse.json(
      { error: "Debug endpoint is disabled in production. Set ALLOW_DEBUG=true to enable." },
      { status: 403 }
    );
  }

  const report: Record<string, unknown> = {
    timestamp: new Date().toISOString(),
    node: process.version,
    env: process.env.NODE_ENV,
  };

  // ── 1. Environment variables ────────────────────────────────────────────────
  const clientId = process.env.GOOGLE_CLIENT_ID ?? "";
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET ?? "";
  const refreshToken = process.env.GOOGLE_REFRESH_TOKEN ?? "";
  const photosFolder = process.env.PHOTOS_FOLDER_ID ?? "";
  const videosFolder = process.env.VIDEOS_FOLDER_ID ?? "";

  report.envVars = {
    GOOGLE_CLIENT_ID: clientId ? `✓ set (${clientId.slice(0, 20)}...)` : "✗ MISSING",
    GOOGLE_CLIENT_SECRET: clientSecret ? `✓ set (${clientSecret.slice(0, 6)}...)` : "✗ MISSING",
    GOOGLE_REFRESH_TOKEN: refreshToken ? `✓ set (${refreshToken.length} chars)` : "✗ MISSING",
    PHOTOS_FOLDER_ID: photosFolder ? `✓ set (${photosFolder})` : "✗ MISSING",
    VIDEOS_FOLDER_ID: videosFolder ? `✓ set (${videosFolder})` : "✗ MISSING",
  };

  const envOk = clientId && clientSecret && refreshToken && photosFolder && videosFolder;
  if (!envOk) {
    report.status = "FAILED — missing environment variables";
    return NextResponse.json(report, { status: 500 });
  }

  // ── 2. Google OAuth2 Auth ───────────────────────────────────────────────────
  let authResult: unknown;
  try {
    const drive = getDriveClient();
    // Call about.get to verify auth works end-to-end
    const aboutRes = await drive.about.get({ fields: "user" });
    authResult = {
      success: true,
      authenticatedAs: aboutRes.data.user?.emailAddress ?? "unknown",
    };
    console.log("[debug-drive] ✓ OAuth2 auth successful");
  } catch (err: unknown) {
    authResult = {
      success: false,
      error: err instanceof Error ? err.message : String(err),
      hint: err instanceof Error && err.message.includes("invalid_grant")
        ? "Refresh token expired or revoked — run scripts/get-token.mjs again"
        : err instanceof Error && err.message.includes("invalid_client")
        ? "GOOGLE_CLIENT_ID or GOOGLE_CLIENT_SECRET is wrong"
        : "Check GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REFRESH_TOKEN",
    };
    console.error("[debug-drive] ✗ Auth failed:", err);
  }
  report.googleAuth = authResult;

  // Only continue if auth succeeded
  if (!(authResult as { success: boolean }).success) {
    report.status = "FAILED — authentication error";
    return NextResponse.json(report, { status: 500 });
  }

  // ── 3. Folder access ────────────────────────────────────────────────────────
  const [photosDiag, videosDiag] = await Promise.all([
    checkFolderAccess(photosFolder),
    checkFolderAccess(videosFolder),
  ]);

  report.photosFolder = {
    folderId: photosDiag.folderId,
    accessible: photosDiag.accessible,
    fileCount: photosDiag.fileCount,
    ...(photosDiag.error && {
      error: photosDiag.error,
      hint: "Share this folder with the service account email (Editor access)",
    }),
  };

  report.videosFolder = {
    folderId: videosDiag.folderId,
    accessible: videosDiag.accessible,
    fileCount: videosDiag.fileCount,
    ...(videosDiag.error && {
      error: videosDiag.error,
      hint: "Share this folder with the service account email (Editor access)",
    }),
  };

  // ── 6. Overall status ───────────────────────────────────────────────────────
  const allOk =
    (authResult as { success: boolean }).success &&
    photosDiag.accessible &&
    videosDiag.accessible;

  report.status = allOk ? "✓ ALL CHECKS PASSED — ready to upload" : "✗ SOME CHECKS FAILED — see details above";

  return NextResponse.json(report, {
    status: allOk ? 200 : 500,
    headers: { "Content-Type": "application/json" },
  });
}
