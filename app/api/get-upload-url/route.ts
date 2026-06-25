import { NextRequest, NextResponse } from "next/server";
import { getAccessToken } from "@/lib/google-drive";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    const { filename, mimeType, fileType } = await request.json() as {
      filename: string;
      mimeType: string;
      fileType: "photo" | "video";
    };

    const folderId =
      fileType === "video"
        ? process.env.VIDEOS_FOLDER_ID
        : process.env.PHOTOS_FOLDER_ID;

    if (!folderId) {
      return NextResponse.json({ error: "Folder not configured" }, { status: 500 });
    }

    const token = await getAccessToken();

    // Initiate a resumable upload session — Google Drive returns a one-time upload URL
    const res = await fetch(
      "https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
          "X-Upload-Content-Type": mimeType || "application/octet-stream",
        },
        body: JSON.stringify({
          name: filename,
          parents: [folderId],
        }),
      }
    );

    if (!res.ok) {
      const text = await res.text();
      console.error("[get-upload-url] Drive error:", text);
      return NextResponse.json({ error: "Failed to create upload session" }, { status: 500 });
    }

    const uploadUrl = res.headers.get("Location");
    if (!uploadUrl) {
      return NextResponse.json({ error: "No upload URL returned" }, { status: 500 });
    }

    return NextResponse.json({ uploadUrl });
  } catch (err) {
    console.error("[get-upload-url] Error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Unknown error" },
      { status: 500 }
    );
  }
}
