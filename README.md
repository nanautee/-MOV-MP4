# MOV → MP4

Локальный конвертер: контейнер MOV → MP4 без перекодирования (`ffmpeg -c copy`). Есть CLI и веб-интерфейс с drag-and-drop.

## Быстрый старт

```bash
git clone https://github.com/nanautee/-MOV-MP4.git
cd ./-MOV-MP4
npm install
npm run web
```

Если оболочка ругается на имя папки с ведущим дефисом, используйте `cd -- -MOV-MP4` или `cd "./-MOV-MP4"`.

## FFmpeg

Без **FFmpeg** проект не работает. Скачать сборки для своей ОС:

**Официальная страница загрузки:** [https://ffmpeg.org/download.html](https://ffmpeg.org/download.html)

На Windows после установки добавьте каталог с `ffmpeg.exe` в переменную **PATH**, либо установите через [WinGet](https://learn.microsoft.com/windows/package-manager/winget/):

```powershell
winget install -e --id Gyan.FFmpeg --source winget --accept-package-agreements --accept-source-agreements
```

Проверка:

```powershell
ffmpeg -version
```

## Запуск

После `npm install`:

```bash
npm run web
```

Откройте в браузере адрес из консоли (по умолчанию порт `3847`). Другой порт: `PORT=3848 npm run web` (в PowerShell: `$env:PORT='3848'; npm run web`).

CLI:

```bash
npm run convert -- путь/к/файлу.mov
```

## Лицензия

См. файл [LICENSE](LICENSE).
