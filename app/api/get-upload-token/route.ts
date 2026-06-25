import { NextResponse } from "next/server";
import { getAccessToken } from "@/lib/google-drive";

export const runtime = "nodejs";

export async function GET() {
  try {
    const token = await getAccessToken();
    return NextResponse.json({
      accessToken: token,
      videosFolderId: process.env.VIDEOS_FOLDER_ID,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Unknown error" },
      { status: 500 }
    );
  }
}
