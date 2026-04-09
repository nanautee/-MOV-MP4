import path from "node:path";
import { convertMovToMp4 } from "./convert.js";

function printUsage(): void {
  console.log(`
Использование:
  npm run convert -- <вход.mov> [выход.mp4]

Без второго аргумента создаётся файл рядом с тем же именем и расширением .mp4.

Режим: remux (копирование дорожек без перекодирования) — качество не теряется.
Нужен FFmpeg в PATH: https://ffmpeg.org/download.html
`);
}

const args = process.argv.slice(2);

if (args.length === 0 || args[0] === "-h" || args[0] === "--help") {
  printUsage();
  process.exit(args.length === 0 ? 1 : 0);
}

const input = args[0];
const output = args[1];

convertMovToMp4(path.resolve(input), output ? path.resolve(output) : undefined)
  .then(() => {
    const out = output ?? path.join(
      path.dirname(path.resolve(input)),
      `${path.basename(input, path.extname(input))}.mp4`
    );
    console.log("Готово:", out);
  })
  .catch((e: Error) => {
    console.error(e.message);
    process.exit(1);
  });
