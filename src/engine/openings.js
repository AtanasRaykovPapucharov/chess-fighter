/**
 * Имена на дебюти (най-често срещаните), по последователност от ходове от началната позиция.
 * openingOf(sans) връща най-дългото съвпадение: { id, bg, en, ply }.
 */
const RAW = [
  ['e4', "King's Pawn Opening", 'Дебют на царската пешка'],
  ['e4 e5', 'Open Game', 'Открита игра'],
  ['e4 e5 Nf3', "King's Knight Opening", 'Дебют на царския кон'],
  ['e4 e5 Nf3 Nc6 Bc4', 'Italian Game', 'Италианска партия'],
  ['e4 e5 Nf3 Nc6 Bc4 Bc5', 'Giuoco Piano', 'Джуоко пиано'],
  ['e4 e5 Nf3 Nc6 Bc4 Bc5 b4', 'Evans Gambit', 'Гамбит на Еванс'],
  ['e4 e5 Nf3 Nc6 Bc4 Nf6', 'Two Knights Defence', 'Защита на двата коня'],
  ['e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5 exd5 Nxd5 Nxf7', 'Fried Liver Attack', 'Атака „Фрид Ливър“'],
  ['e4 e5 Nf3 Nc6 Bc4 Be7', 'Hungarian Defence', 'Унгарска защита'],
  ['e4 e5 Nf3 Nc6 Bb5', 'Ruy Lopez', 'Испанска партия'],
  ['e4 e5 Nf3 Nc6 Bb5 a6', 'Ruy Lopez, Morphy Defence', 'Испанска партия: защита на Морфи'],
  ['e4 e5 Nf3 Nc6 Bb5 a6 Bxc6', 'Ruy Lopez, Exchange Variation', 'Испанска партия: разменен вариант'],
  ['e4 e5 Nf3 Nc6 Bb5 Nf6', 'Ruy Lopez, Berlin Defence', 'Испанска партия: Берлинска защита'],
  ['e4 e5 Nf3 Nc6 d4', 'Scotch Game', 'Шотландска партия'],
  ['e4 e5 Nf3 Nc6 Nc3', 'Three Knights Game', 'Партия на трите коня'],
  ['e4 e5 Nf3 Nc6 Nc3 Nf6', 'Four Knights Game', 'Партия на четирите коня'],
  ['e4 e5 Nf3 Nf6', "Petrov's Defence", 'Руска партия (защита на Петров)'],
  ['e4 e5 Nf3 d6', 'Philidor Defence', 'Защита на Филидор'],
  ['e4 e5 Nf3 f5', 'Latvian Gambit', 'Латвийски гамбит'],
  ['e4 e5 f4', "King's Gambit", 'Царски гамбит'],
  ['e4 e5 f4 exf4', "King's Gambit Accepted", 'Приет царски гамбит'],
  ['e4 e5 Bc4', "Bishop's Opening", 'Дебют на офицера'],
  ['e4 e5 Nc3', 'Vienna Game', 'Виенска партия'],
  ['e4 e5 d4', 'Centre Game', 'Централна партия'],
  ['e4 e5 d4 exd4 c3', 'Danish Gambit', 'Датски гамбит'],
  ['e4 e5 Qh5', 'Early Queen Attack', 'Ранна атака с царицата'],
  ['e4 c5', 'Sicilian Defence', 'Сицилианска защита'],
  ['e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6', 'Sicilian, Najdorf', 'Сицилианска: вариант Найдорф'],
  ['e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 g6', 'Sicilian, Dragon', 'Сицилианска: Драконов вариант'],
  ['e4 c5 Nf3 Nc6 d4 cxd4 Nxd4 Nf6 Nc3 e5', 'Sicilian, Sveshnikov', 'Сицилианска: вариант Свешников'],
  ['e4 c5 Nc3', 'Closed Sicilian', 'Затворена сицилианска'],
  ['e4 c5 c3', 'Sicilian, Alapin', 'Сицилианска: вариант Алапин'],
  ['e4 c5 d4 cxd4 c3', 'Smith–Morra Gambit', 'Гамбит Смит–Мора'],
  ['e4 e6', 'French Defence', 'Френска защита'],
  ['e4 e6 d4 d5 e5', 'French, Advance Variation', 'Френска: вариант с напредване'],
  ['e4 e6 d4 d5 Nd2', 'French, Tarrasch Variation', 'Френска: вариант Тараш'],
  ['e4 e6 d4 d5 exd5', 'French, Exchange Variation', 'Френска: разменен вариант'],
  ['e4 c6', 'Caro–Kann Defence', 'Защита Каро–Кан'],
  ['e4 c6 d4 d5 e5', 'Caro–Kann, Advance Variation', 'Каро–Кан: вариант с напредване'],
  ['e4 d5', 'Scandinavian Defence', 'Скандинавска защита'],
  ['e4 Nf6', "Alekhine's Defence", 'Защита Алехин'],
  ['e4 d6', 'Pirc Defence', 'Защита Пирц'],
  ['e4 g6', 'Modern Defence', 'Модерна защита'],
  ['e4 Nc6', 'Nimzowitsch Defence', 'Защита Нимцович'],
  ['e4 b6', "Owen's Defence", 'Защита на Оуен'],
  ['d4', "Queen's Pawn Opening", 'Дебют на дамската пешка'],
  ['d4 d5', 'Closed Game', 'Затворена игра'],
  ['d4 d5 c4', "Queen's Gambit", 'Дамски гамбит'],
  ['d4 d5 c4 dxc4', "Queen's Gambit Accepted", 'Приет дамски гамбит'],
  ['d4 d5 c4 e6', "Queen's Gambit Declined", 'Отказан дамски гамбит'],
  ['d4 d5 c4 c6', 'Slav Defence', 'Славянска защита'],
  ['d4 d5 c4 e5', 'Albin Countergambit', 'Контрагамбит на Албин'],
  ['d4 d5 e4', 'Blackmar–Diemer Gambit', 'Гамбит Блекмар–Димер'],
  ['d4 d5 Bf4', 'London System', 'Лондонска система'],
  ['d4 d5 Nf3 Nf6 Bf4', 'London System', 'Лондонска система'],
  ['d4 Nf6 Bf4', 'London System', 'Лондонска система'],
  ['d4 Nf6 Nf3 d5 Bf4', 'London System', 'Лондонска система'],
  ['d4 Nf6', 'Indian Defence', 'Индийска защита'],
  ['d4 Nf6 c4 g6', "King's Indian Defence", 'Староиндийска защита'],
  ['d4 Nf6 c4 g6 Nc3 d5', 'Grünfeld Defence', 'Защита Грюнфелд'],
  ['d4 Nf6 c4 e6 Nc3 Bb4', 'Nimzo-Indian Defence', 'Нимцоиндийска защита'],
  ['d4 Nf6 c4 e6 Nf3 b6', "Queen's Indian Defence", 'Новоиндийска защита'],
  ['d4 Nf6 c4 e6 g3', 'Catalan Opening', 'Каталонско начало'],
  ['d4 Nf6 c4 c5', 'Benoni Defence', 'Защита Бенони'],
  ['d4 Nf6 c4 c5 d5 b5', 'Benko Gambit', 'Гамбит Бенко'],
  ['d4 Nf6 c4 e5', 'Budapest Gambit', 'Будапещенски гамбит'],
  ['d4 f5', 'Dutch Defence', 'Холандска защита'],
  ['d4 e5', 'Englund Gambit', 'Гамбит Енглунд'],
  ['c4', 'English Opening', 'Английско начало'],
  ['c4 e5', 'English, Reversed Sicilian', 'Английско: обърната сицилианска'],
  ['Nf3', 'Réti Opening', 'Начало Рети'],
  ['g3', "King's Fianchetto Opening", 'Царско фианкето'],
  ['b3', 'Nimzo-Larsen Attack', 'Атака Нимцович–Ларсен'],
  ['f4', "Bird's Opening", 'Начало на Бърд'],
  ['f4 e5', "From's Gambit", 'Гамбит на Фром'],
]

export const OPENINGS = RAW.map(([m, en, bg]) => ({ moves: m.split(' '), en, bg }))

const clean = (s) => String(s || '').replace(/[+#?!]/g, '')

/** Най-дългият дебют, с който започва партията (само от стандартната начална позиция) */
export function openingOf(sans) {
  if (!sans?.length) return null
  const g = sans.map(clean)
  let best = null
  for (const o of OPENINGS) {
    if (o.moves.length > g.length || (best && o.moves.length <= best.ply)) continue
    if (o.moves.every((m, i) => m === g[i])) best = { en: o.en, bg: o.bg, ply: o.moves.length }
  }
  return best
}

const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR'
/** Само за партии от стандартната начална позиция (не Chess960 / задачи) */
export function openingFor(startFen, sans) {
  if (startFen && String(startFen).split(' ')[0] !== START) return null
  return openingOf(sans)
}
