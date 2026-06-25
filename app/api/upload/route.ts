import { NextRequest, NextResponse } from "next/server";
import Busboy from "busboy";
import { Readable } from "stream";
import { uploadStreamToDrive } from "@/lib/google-drive";
import { getFileType } from "@/utils/validation";
import type { UploadResponse } from "@/types";

// Node.js runtime required: googleapis uses Node streams; Edge runtime won't work
export const runtime = "nodejs";

// Allow up to 10 minutes for very large file uploads
export const maxDuration = 600;

export async function POST(request: NextRequest): Promise<NextResponse> {
  const photosFolder = process.env.PHOTOS_FOLDER_ID;
  const videosFolder = process.env.VIDEOS_FOLDER_ID;

  if (!photosFolder || !videosFolder) {
    console.error("Missing PHOTOS_FOLDER_ID or VIDEOS_FOLDER_ID");
    return NextResponse.json(
      { error: "Сервер не настроен. Обратитесь к организатору." },
      { status: 500 }
    );
  }

  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.includes("multipart/form-data")) {
    return NextResponse.json({ error: "Ожидается multipart/form-data." }, { status: 400 });
  }

  const bb = Busboy({
    headers: { "content-type": contentType },
    limits: {
      fileSize: Infinity, // no artificial size cap — Drive storage is the limit
      files: 50,
    },
  });

  // Collect upload promises as busboy emits each file
  const uploadPromises: Promise<{ name: string } | null>[] = [];
  const errors: string[] = [];

  bb.on("file", (fieldname, fileStream, info) => {
    const { filename, mimeType } = info;

    const fileType = getFileType({ name: filename, type: mimeType });
    if (!fileType) {
      errors.push(`"${filename}": неподдерживаемый формат файла`);
      fileStream.resume(); // discard stream so busboy can continue
      return;
    }

    const folderId = fileType === "video" ? videosFolder : photosFolder;

    // Stream directly to Google Drive — no disk, no RAM buffer
    const promise = uploadStreamToDrive(fileStream, filename, mimeType, folderId)
      .then((result) => ({ name: result.name }))
      .catch((err) => {
        console.error(`Drive upload failed for "${filename}":`, err);
        errors.push(`"${filename}": не удалось загрузить в Google Drive`);
        return null;
      });

    uploadPromises.push(promise);
  });

  // Convert Web ReadableStream (Next.js App Router) → Node.js Readable (busboy)
  const nodeReadable = Readable.fromWeb(
    request.body as Parameters<typeof Readable.fromWeb>[0]
  );

  await new Promise<void>((resolve, reject) => {
    bb.on("finish", resolve);
    bb.on("error", (err) => {
      console.error("Busboy error:", err);
      reject(err);
    });
    nodeReadable.pipe(bb);
  });

  // Wait for all in-flight Drive uploads to complete
  const results = await Promise.all(uploadPromises);
  const uploaded = results.filter(Boolean).length;

  const response: UploadResponse = {
    success: uploaded > 0,
    uploaded,
    failed: errors.length,
    errors,
  };

  return NextResponse.json(response, { status: 200 });
}
