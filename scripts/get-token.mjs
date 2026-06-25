/**
 * Run ONCE to get a refresh token.
 * Usage: node scripts/get-token.mjs
 */
import { createServer } from "http";
import { readFileSync } from "fs";
import { google } from "googleapis";

// ── Read .env.local ────────────────────────────────────────────────────────────
let clientId = process.env.GOOGLE_CLIENT_ID;
let clientSecret = process.env.GOOGLE_CLIENT_SECRET;

try {
  const env = readFileSync(".env.local", "utf8");
  for (const line of env.split("\n")) {
    const eqIdx = line.indexOf("=");
    if (eqIdx === -1) continue;
    const key = line.slice(0, eqIdx).trim();
    const val = line.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, "");
    if (key === "GOOGLE_CLIENT_ID" && !clientId) clientId = val;
    if (key === "GOOGLE_CLIENT_SECRET" && !clientSecret) clientSecret = val;
  }
} catch { /* ignore */ }

if (!clientId || !clientSecret) {
  console.error("\n❌  Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in .env.local first.\n");
  process.exit(1);
}

const REDIRECT = "http://localhost:3000/oauth-callback";

const oauth2Client = new google.auth.OAuth2(clientId, clientSecret, REDIRECT);

const authUrl = oauth2Client.generateAuthUrl({
  access_type: "offline",
  prompt: "consent",
  scope: ["https://www.googleapis.com/auth/drive"],
});

const server = createServer(async (req, res) => {
  if (!req.url?.startsWith("/oauth-callback")) return;

  const code = new URL(req.url, "http://localhost:3000").searchParams.get("code");
  if (!code) {
    res.writeHead(400);
    res.end("No code.");
    return;
  }

  try {
    const { tokens } = await oauth2Client.getToken(code);
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    res.end(`<html><body style="font-family:sans-serif;padding:40px;background:#FAF7F2">
      <h2 style="color:#9B7520">✅ Готово! Токен получен.</h2>
      <p>Скопируйте токен из терминала и добавьте в .env.local</p>
      <p>Это окно можно закрыть.</p>
    </body></html>`);
    server.close();

    console.log("\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
    console.log("  ✅  Добавьте в .env.local:");
    console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n");
    console.log(`GOOGLE_REFRESH_TOKEN=${tokens.refresh_token}\n`);
    console.log("Затем запустите: npm run dev\n");
  } catch (err) {
    res.writeHead(500);
    res.end(`Error: ${err.message}`);
    console.error("\n❌  Ошибка:", err.message);
    server.close();
  }
});

server.listen(3000, () => {
  console.log("\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
  console.log("  Откройте в браузере:");
  console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n");
  console.log(authUrl);
  console.log("\n(Жду callback на http://localhost:3000/oauth-callback ...)\n");
});
