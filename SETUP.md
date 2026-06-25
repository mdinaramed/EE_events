# Event Memories — Setup Guide

---

## 1. Add the couple's photo

Copy your photo into the `public/` folder and rename it to `hero.jpg`:

```
public/
└── hero.jpg   ← place the photo here
```

The site uses it as the full-width hero background. Portrait (iPhone) orientation works best.

---

## 2. Google Cloud Setup (one-time)

### 2a. Create a project
1. [console.cloud.google.com](https://console.cloud.google.com) → New Project
2. Note the **Project ID** (e.g. `events-500419`)

### 2b. Enable Google Drive API
APIs & Services → Library → **Google Drive API** → Enable

### 2c. Create Service Account
APIs & Services → Credentials → Create Credentials → **Service Account**
- Name: `event-memories-uploader`
- Your existing SA: `events-memories@events-500419.iam.gserviceaccount.com`

### 2d. Generate JSON key
Click the service account → **Keys** → Add Key → Create → **JSON**
→ `credentials.json` downloads

---

## 3. Share Drive Folders with the Service Account

Both folders are already configured. Share them with:
```
events-memories@events-500419.iam.gserviceaccount.com
```

For each folder:
1. Open in Google Drive → right-click → **Share**
2. Paste the SA email → role: **Editor** → Send

| Folder  | ID |
|---------|----|
| Photos  | `1VJB0a-oRNvelIFeuUpFpsOlvjOY4rL6K` |
| Videos  | `19UBmSIlCZ0f5S7JMHAi1SEDyZKuDwBVn` |

---

## 4. Configure Environment Variables

```bash
cp .env.local.example .env.local
```

Fill in `.env.local` using values from `credentials.json`:

```env
GOOGLE_CLIENT_EMAIL=events-memories@events-500419.iam.gserviceaccount.com
GOOGLE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nMIIEvA...\n-----END PRIVATE KEY-----\n"
GOOGLE_PROJECT_ID=events-500419

PHOTOS_FOLDER_ID=1VJB0a-oRNvelIFeuUpFpsOlvjOY4rL6K
VIDEOS_FOLDER_ID=19UBmSIlCZ0f5S7JMHAi1SEDyZKuDwBVn
```

### GOOGLE_PRIVATE_KEY — exact format required

1. Open `credentials.json`
2. Find the `"private_key"` field
3. Copy the **entire value** (from the first `"` to the last `"`, not including the quotes)
4. Paste it in `.env.local` wrapped in double quotes
5. Keep all `\n` as literal backslash-n — do NOT press Enter inside the key

Correct example:
```
GOOGLE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nMIIE...\n-----END PRIVATE KEY-----\n"
```

---

## 5. Run Locally

```bash
npm install
npm run dev
```

→ [http://localhost:3000](http://localhost:3000)

`NODE_OPTIONS=--openssl-legacy-provider` is automatically included in the dev script — this fixes the `ERR_OSSL_UNSUPPORTED` error on Node.js 18+.

### Test on your phone

```bash
ipconfig getifaddr en0   # macOS — get your local IP
```

Open `http://YOUR-IP:3000` on iPhone or Android.

---

## 6. Verify Google Drive is working

After starting `npm run dev`, open:
```
http://localhost:3000/api/debug-drive
```

You'll see a JSON report:
```json
{
  "googleAuth":   { "success": true },
  "driveApi":     { "success": true },
  "photosFolder": { "accessible": true },
  "videosFolder": { "accessible": true },
  "status": "✓ ALL CHECKS PASSED — ready to upload"
}
```

If any check fails, the `"error"` and `"hint"` fields explain the issue.

---

## 7. Deploy to Vercel

```bash
git init && git add . && git commit -m "Event Memories"
gh repo create event-memories --private --push --source=.
```

1. [vercel.com](https://vercel.com) → Add New Project → import repo
2. Add 5 environment variables from `.env.local`
3. For Vercel, also add: `NODE_OPTIONS` = `--openssl-legacy-provider`

### Payload limits
| Plan | Max body | Use case |
|------|----------|----------|
| Hobby | 4.5 MB | Photos only |
| Pro   | 50 MB  | Photos + short clips |
| Enterprise | Custom | Large videos |

---

## Design Features

- **Bilingual** — toggle Russian ↔ Казахша in top-right corner
- **Hero photo** — full-width with warm dark gradient overlay
- **Gold numbers** — 45 & 50 with script names Елена / Ерлан
- **3-step how-it-works** section
- **Real upload progress** — live % bar via XHR
- **No file size limit** — only your Drive storage counts
- **1 GB warning** — shown for very large files but not blocked

---

## Project Structure

```
Events_qr/
├── public/
│   └── hero.jpg                  ← place couple's photo here
├── app/
│   ├── layout.tsx
│   ├── globals.css               ← gold CSS vars + Cormorant Garamond font
│   ├── page.tsx                  ← full page (hero + upload + bilingual)
│   └── api/
│       ├── upload/route.ts       ← streaming multipart → Google Drive
│       └── debug-drive/route.ts  ← diagnostic endpoint
├── components/
│   ├── UploadButton.tsx
│   ├── FilePreview.tsx
│   ├── SuccessScreen.tsx
│   └── UploadProgress.tsx
├── lib/
│   ├── google-drive.ts           ← Drive auth (robust key parsing) + upload
│   ├── translations.ts           ← Russian + Kazakh strings
│   └── cn.ts
├── types/index.ts
├── utils/validation.ts
└── .env.local.example
```
