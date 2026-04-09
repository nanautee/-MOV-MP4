import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";

export interface ConvertOptions {
  /** Путь к ffmpeg (по умолчанию из PATH) */
  ffmpegPath?: string;
  /** Переместить метаданные в начало файла (удобнее для веб-стриминга) */
  faststart?: boolean;
  /** Не дублировать вывод ffmpeg в консоль (удобно для веб-сервера) */
  quiet?: boolean;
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

  const stdio = options.quiet
    ? (["ignore", "ignore", "pipe"] as const)
    : (["ignore", "inherit", "inherit"] as const);

  return new Promise((resolve, reject) => {
    const child = spawn(ffmpeg, args, {
      stdio: [...stdio],
      windowsHide: true,
    });

    let stderr = "";
    if (options.quiet && child.stderr) {
      child.stderr.setEncoding("utf8");
      child.stderr.on("data", (chunk: string) => {
        stderr += chunk;
        if (stderr.length > 8000) stderr = stderr.slice(-4000);
      });
    }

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
      else {
        const hint = stderr.trim() ? `: ${stderr.trim()}` : "";
        reject(new Error(`ffmpeg завершился с кодом ${code}${hint}`));
      }
    });
  });
}
