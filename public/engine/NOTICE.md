# Stockfish.js в CHESS FIGHTER

Тази папка съдържа шахматния двигател **Stockfish.js 19.0.1** (вариант „lite, single-threaded“), който CHESS FIGHTER използва за анализ на ходовете, подсказки и най-силните противници.

| | |
|---|---|
| Програма | Stockfish.js 19.0.1, базиран на Stockfish 19 |
| Авторски права | © T. Romstad, M. Costalba, J. Kiiski, G. Linscott и другите автори на Stockfish (виж `AUTHORS.txt`); © 2026 Chess.com, LLC (Stockfish.js); Nathan Rugg |
| Лиценз | GNU General Public License v3 (`LICENSE-GPL-3.0.txt`) |
| Upstream | https://github.com/nmrugg/stockfish.js (таг `v19.0.1`, commit `0d5dd7944f88c817c07a26bc4fb1905d5f9c46d6`) и https://github.com/official-stockfish/Stockfish |
| npm пакет | `stockfish@19.0.1` (файловете `bin/stockfish-19-lite-single.js` и `bin/stockfish-19-lite-single.wasm`) |
| Невронна мрежа (NNUE) | `nn-61e7af4bb97d.nnue` от Chris Bao (sscg13), вградена в `.wasm` файла: https://tests.stockfishchess.org/nns?network_name=nn-61e7af4bb97d |
| Промени | **Няма.** Файловете се разпространяват точно както са публикувани в npm пакета `stockfish@19.0.1`. |

## Файлове

| Файл | SHA-256 |
|---|---|
| `stockfish-19-lite-single.js` | `ccb130d7ff29408531c47d859a49f91d59d4f482d05a53eb1a3231a4f624c91a` |
| `stockfish-19-lite-single.wasm` | `ee4f115bdb2d32cadf96cada104a05b5ec257d7ad6f57582190b49bc71f096de` |
| `source/stockfish.js-19.0.1-source.zip` | пълният изходен код на точно тази версия (`git archive v19.0.1`), заедно със скрипта за компилация `build.js` |

Инструкциите за компилация са в `source/BUILD-INSTRUCTIONS.md`.

## Как е свързан с приложението

Stockfish работи като **отделна програма**: зарежда се в собствен Web Worker (`new Worker('/engine/stockfish-19-lite-single.js')`), а приложението общува с него само с текстови съобщения по протокола UCI (`uci`, `position`, `go`, `bestmove` и т.н.). Кодът на CHESS FIGHTER не е свързан, вграден или компилиран заедно с двигателя. Ако Stockfish липсва или не се зареди, играта продължава със собствения си вграден двигател.

## Данни за обучение на мрежите

Мрежите на Stockfish са обучени с данни, сред които и данни, предоставени от проекта Leela Chess Zero под лиценза Open Database License (ODbL): https://opendatacommons.org/licenses/odbl/

## Права на потребителя

Имате право да изпълнявате, изучавате, променяте и разпространявате Stockfish според условията на GPL-3.0. Пълният текст на лиценза е в `LICENSE-GPL-3.0.txt`, а изходният код е в `source/`.
