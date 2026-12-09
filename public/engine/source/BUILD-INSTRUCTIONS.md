# Компилация на stockfish-19-lite-single.js / .wasm

Изходният код в `stockfish.js-19.0.1-source.zip` е точно тагът `v19.0.1` от https://github.com/nmrugg/stockfish.js (commit `0d5dd7944f88c817c07a26bc4fb1905d5f9c46d6`). Той съдържа C++ кода на Stockfish 19 (`src/`), emscripten кода в `src/emscripten/` и скрипта за компилация `build.js`.

## Изисквания

- [emscripten 6.0.9](https://emscripten.org/docs/getting_started/downloads.html) (това е версията, която `build.js` проверява)
- Node.js
- `make`, `curl` или `wget` (за свалянето на невронната мрежа)

## Стъпки

```bash
unzip stockfish.js-19.0.1-source.zip
cd stockfish.js-19.0.1

# сваля мрежата nn-61e7af4bb97d.nnue (името съдържа началото на нейния SHA-256)
cd src && make net LITE_NET=yes && cd ..

# компилира варианта lite, single-threaded – същия, който ползва CHESS FIGHTER
node build.js --single-threaded --lite
# или: npm run build-single-lite
```

Резултатът (`stockfish-19-lite-single.js` и `stockfish-19-lite-single.wasm`) се записва в `src/`. За да го използвате в CHESS FIGHTER, копирайте двата файла в `public/engine/`.

Мрежата `nn-61e7af4bb97d.nnue` е достъпна и на https://tests.stockfishchess.org/api/nn/nn-61e7af4bb97d.nnue

## Промени спрямо upstream

Няма. CHESS FIGHTER използва непроменените файлове от npm пакета `stockfish@19.0.1`.
