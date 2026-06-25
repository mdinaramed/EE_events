import { google } from "googleapis";
import type { Readable } from "stream";

// ─── OAuth2 auth client ───────────────────────────────────────────────────────
// Files are uploaded as the real Google account owner → stored in their Drive quota.
// Service accounts can't do this for personal Drive folders (they have no quota).
function buildAuthClient() {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const refreshToken = process.env.GOOGLE_REFRESH_TOKEN;

  if (!clientId) throw new Error("[google-drive] GOOGLE_CLIENT_ID is not set");
  if (!clientSecret) throw new Error("[google-drive] GOOGLE_CLIENT_SECRET is not set");
  if (!refreshToken) throw new Error("[google-drive] GOOGLE_REFRESH_TOKEN is not set");

  const oauth2Client = new google.auth.OAuth2(clientId, clientSecret, "http://localhost:3000/oauth-callback");
  oauth2Client.setCredentials({ refresh_token: refreshToken });

  console.log("[google-drive] Initialising OAuth2 auth");
  return oauth2Client;
}

export function getDriveClient() {
  const auth = buildAuthClient();
  return google.drive({ version: "v3", auth });
}

export async function getAccessToken(): Promise<string> {
  const auth = buildAuthClient();
  const { token } = await auth.getAccessToken();
  if (!token) throw new Error("[google-drive] Could not get access token");
  return token;
}

export interface DriveUploadResult {
  id: string;
  name: string;
}

/**
 * Stream a file directly to Google Drive without loading it into RAM.
 * googleapis uses the resumable upload protocol automatically for streams.
 */
export async function uploadStreamToDrive(
  stream: Readable | NodeJS.ReadableStream,
  fileName: string,
  mimeType: string,
  folderId: string
): Promise<DriveUploadResult> {
  console.log(`[google-drive] Uploading "${fileName}" (${mimeType}) → folder ${folderId}`);

  const drive = getDriveClient();

  const response = await drive.files.create({
    requestBody: {
      name: fileName,
      parents: [folderId],
    },
    media: {
      mimeType: mimeType || "application/octet-stream",
      body: stream,
    },
    fields: "id, name",
  });

  if (!response.data.id || !response.data.name) {
    throw new Error("[google-drive] Drive did not return file metadata after upload");
  }

  console.log(`[google-drive] ✓ Uploaded "${response.data.name}" (id: ${response.data.id})`);

  return {
    id: response.data.id,
    name: response.data.name,
  };
}

// ─── Diagnostics helper (used by /api/debug-drive) ────────────────────────────
export interface FolderDiagnostic {
  folderId: string;
  accessible: boolean;
  fileCount?: number;
  error?: string;
}

export async function checkFolderAccess(folderId: string): Promise<FolderDiagnostic> {
  try {
    const drive = getDriveClient();
    const res = await drive.files.list({
      q: `'${folderId}' in parents and trashed = false`,
      pageSize: 5,
      fields: "files(id, name)",
    });
    return {
      folderId,
      accessible: true,
      fileCount: res.data.files?.length ?? 0,
    };
  } catch (err: unknown) {
    return {
      folderId,
      accessible: false,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}
