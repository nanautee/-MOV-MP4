import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";

export interface ConvertOptions {
  /** Путь к ffmpeg (по умолчанию из PATH) */
  ffmpegPath?: string;
  /** Переместить метаданные в начало файла (удобнее для веб-стриминга) */
  faststart?: boolean;
}

function defaultOutPath(movPath: string): string {
  const dir = path.dirname(movPath);
  const base = path.basename(movPath, path.extname(movPath));
  return path.join(dir, `${base}.mp4`);
}

/**
 * Конвертация MOV → MP4 без перекодирования: потоки копируются как есть (`-c copy`).
 * Качество не меняется; требуется установленный FFmpeg в PATH или `ffmpegPath`.
 */
export function convertMovToMp4(
  inputMov: string,
  outputMp4?: string,
  options: ConvertOptions = {}
): Promise<void> {
  const resolvedIn = path.resolve(inputMov);
  if (!existsSync(resolvedIn)) {
    return Promise.reject(new Error(`Файл не найден: ${resolvedIn}`));
  }

  const resolvedOut = outputMp4
    ? path.resolve(outputMp4)
    : defaultOutPath(resolvedIn);

  const ffmpeg = options.ffmpegPath ?? "ffmpeg";
  const args = [
    "-hide_banner",
    "-loglevel",
    "error",
    "-i",
    resolvedIn,
    "-map",
    "0",
    "-c",
    "copy",
    "-avoid_negative_ts",
    "make_zero",
  ];

  if (options.faststart !== false) {
    args.push("-movflags", "+faststart");
  }

  args.push("-y", resolvedOut);

  return new Promise((resolve, reject) => {
    const child = spawn(ffmpeg, args, {
      stdio: ["ignore", "inherit", "inherit"],
      windowsHide: true,
    });

    child.on("error", (err) => {
      reject(
        new Error(
          `Не удалось запустить ffmpeg (${ffmpeg}). Установите FFmpeg и добавьте в PATH: ${String(
            (err as NodeJS.ErrnoException).message
          )}`
        )
      );
    });

    child.on("close", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`ffmpeg завершился с кодом ${code}`));
    });
  });
}
