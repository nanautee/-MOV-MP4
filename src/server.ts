import { randomUUID } from "node:crypto";
import { createReadStream } from "node:fs";
import { mkdir, unlink } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { pipeline } from "node:stream/promises";
import { fileURLToPath } from "node:url";

import express from "express";
import multer from "multer";

import { convertMovToMp4 } from "./convert.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, "..");
const publicDir = path.join(root, "public");

const app = express();
const uploadDir = path.join(os.tmpdir(), "mov-to-mp4-uploads");

await mkdir(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => {
    const safe = path.basename(file.originalname).replace(/[^\w.\- ()\u0400-\u04FF]/g, "_");
    cb(null, `${randomUUID()}-${safe}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 12 * 1024 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (ext === ".mov") cb(null, true);
    else cb(new Error("Нужен файл с расширением .mov"));
  },
});

app.use(express.static(publicDir));

app.post("/api/convert", upload.single("file"), async (req, res) => {
  if (!req.file) {
    res.status(400).json({ error: "Файл не получен" });
    return;
  }

  const inputPath = req.file.path;
  const baseName = path.basename(req.file.originalname, path.extname(req.file.originalname));
  const outName = `${baseName}.mp4`;
  const outputPath = path.join(uploadDir, `${randomUUID()}-${baseName}.mp4`);

  try {
    await convertMovToMp4(inputPath, outputPath, { quiet: true });
    res.setHeader("Content-Type", "video/mp4");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename*=UTF-8''${encodeURIComponent(outName)}`
    );
    await pipeline(createReadStream(outputPath), res);
  } catch (e) {
    if (!res.headersSent) {
      const msg = e instanceof Error ? e.message : String(e);
      res.status(500).json({ error: msg });
    }
  } finally {
    await Promise.all([unlinkQuiet(inputPath), unlinkQuiet(outputPath)]);
  }
});

function unlinkQuiet(filePath: string): Promise<void> {
  return unlink(filePath).catch(() => undefined);
}

app.use(
  (err: unknown, _req: express.Request, res: express.Response, next: express.NextFunction) => {
    if (res.headersSent) {
      next(err);
      return;
    }
    const message = err instanceof Error ? err.message : String(err);
    res.status(400).json({ error: message });
  }
);

const port = Number(process.env.PORT) || 3847;
app.listen(port, () => {
  console.log(`Откройте в браузере: http://localhost:${port}`);
});
