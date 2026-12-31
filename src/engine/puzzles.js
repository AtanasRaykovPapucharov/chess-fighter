/**
 * Ежедневни предизвикателства: "мат в N". Проверени със Stockfish 19 (multipv):
 *   first   – всички първи ходове, които водят до мат в N
 *   replies – защитата на противника след всеки приет ход (главният вариант на Stockfish)
 *   second  – приетите втори ходове (за мат в 3)
 */
export const PUZZLES = [
  { id: 'backrank', fen: '6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1', mate: 1, first: ['d1d8'] },
  { id: 'scholar', fen: 'r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5Q2/PPPP1PPP/RNB1K1NR w KQkq - 2 3', mate: 1, first: ['f3f7'] },
  { id: 'smother', fen: '6rk/6pp/8/6N1/8/8/8/6K1 w - - 0 1', mate: 1, first: ['g5f7'] },
  { id: 'ladder', fen: '6k1/8/8/8/8/8/R7/1R4K1 w - - 0 1', mate: 2, first: ['a2a7', 'b1b7'], replies: { a2a7: 'g8f8', b1b7: 'g8h8' } },
  { id: 'queenbox', fen: 'k7/8/2K5/8/8/8/8/1Q6 w - - 0 1', mate: 1, first: ['b1b7'] },
  { id: 'deflect', fen: '6rk/5Qpp/8/8/8/8/5PPP/4R1K1 w - - 0 1', mate: 2, first: ['e1e8'], replies: { e1e8: 'g8e8' } },
  { id: 'bishop', fen: '3r2k1/5ppp/8/8/8/8/1B3PPP/3R2K1 w - - 0 1', mate: 1, first: ['d1d8'] },
  { id: 'pawn', fen: '5k2/5P2/5K2/8/8/8/8/7R w - - 0 1', mate: 1, first: ['h1h8'] },
  { id: 'queensac', fen: 'r1b3kr/ppp1Bp1p/1b6/n2P4/2p3q1/2Q2N2/P4PPP/RN2R1K1 w - - 0 1', mate: 3, first: ['c3h8'], replies: { c3h8: 'g8h8', e7f6: 'h8g8' }, second: ['e7f6'] },
  // от партии, проверени със Stockfish 19 (виж rushPuzzles.js)
  { id: 'g1', fen: '8/8/pr6/5NrP/1P6/P1k5/2n5/1K6 b - - 2 46', mate: 2, first: ['g5g1'], replies: { g5g1: 'b1a2' } },
  { id: 'g2', fen: '6R1/8/6N1/4p3/PP6/7P/1Q4PK/3k4 w - - 0 69', mate: 2, first: ['g8c8'], replies: { g8c8: 'e5e4' } },
  { id: 'g4', fen: '8/7p/4NP1P/3Q4/1k3P2/4B3/2P1K1P1/5r2 w - - 9 60', mate: 2, first: ['e3d2'], replies: { e3d2: 'b4a3' } },
  { id: 'g5', fen: '4k2r/p2b1ppp/2N5/3pp3/8/PqP1n1b1/1P1N3P/R1B3KR b k - 0 24', mate: 2, first: ['b3d1'], replies: { b3d1: 'd2f1' } },
  { id: 'g6', fen: 'r4rk1/2p2ppp/2b1pn2/p2p4/P2PnPq1/2PBbN2/4K2P/1N1Q3R b - - 0 22', mate: 2, first: ['g4g2'], replies: { g4g2: 'e2e1' } },
  { id: 'g7', fen: '5k2/8/3B2p1/1r2p1P1/2p1P2p/7P/K7/3r4 b - - 5 62', mate: 2, first: ['d1d6'], replies: { d1d6: 'a2a1' } },
  { id: 'g8', fen: '3k4/R7/2B3p1/5pP1/pP3P1p/3p4/1P2PB1P/3NK3 w - - 0 41', mate: 2, first: ['f2b6'], replies: { f2b6: 'd8c8' } },
  { id: 'g9', fen: '2kr4/1p3p2/7r/p2P3p/1PP5/5bn1/3P1P2/B3K2R b - - 1 34', mate: 2, first: ['d8e8'], replies: { d8e8: 'a1e5' } },
  { id: 'g10', fen: '5k2/n1p3p1/pr1P4/P4rBp/5Q1P/1p1K4/1P3PP1/3RR3 w - - 1 37', mate: 2, first: ['f4f5'], replies: { f4f5: 'f8g8' } },
  { id: 'g11', fen: '8/pp4R1/2nkp3/P2pp3/1PRb2Pr/3P1r2/4K3/8 b - - 1 34', mate: 2, first: ['f3f2'], replies: { f3f2: 'e2d1' } },
  { id: 'g12', fen: '6k1/p4p1p/1N6/PP1n3p/R3pb2/8/2rp4/3K4 b - - 1 52', mate: 2, first: ['d5e3'], replies: { d5e3: 'd1e2' } },
  { id: 'g13', fen: '3br1k1/pp1Q2p1/6Np/5p1P/3P4/P4K2/1P3BP1/2R4R w - - 3 27', mate: 2, first: ['d7e8'], replies: { d7e8: 'g8h7' } },
  { id: 'g14', fen: '2b4r/4nkpp/1pq2p2/2bp2P1/r3R2P/5PK1/3B4/3q4 b - - 1 32', mate: 2, first: ['d1g1'], replies: { d1g1: 'g3f4' } },
  { id: 'g15', fen: '5k2/4p3/2R4p/3r1ppP/8/p1b3K1/5PP1/7q b - - 12 44', mate: 2, first: ['d5d3'], replies: { d5d3: 'f2f3' } },
  { id: 'g16', fen: '7k/5Q2/2p2p1p/1p4pB/pb4P1/2q2P2/P1P4P/1K2R1B1 w - - 3 38', mate: 2, first: ['e1e8'], replies: { e1e8: 'b4f8' } },
  { id: 'g17', fen: 'r3k1n1/pp2bp2/5p2/2PPn1P1/3P4/P3Pb2/3Nq2r/RK6 b q - 1 25', mate: 2, first: ['e2d2'], replies: { e2d2: 'a3a4' } },
  { id: 'g18', fen: 'q6r/1R2nkpp/3B4/2N5/2P2p2/3B4/p4PPP/R3Q1K1 w - - 2 32', mate: 2, first: ['e1e7'], replies: { e1e7: 'f7g8' } },
  { id: 'g19', fen: '6k1/5pp1/1pr5/6Pp/1B2Q3/1PN1P1P1/R7/R5K1 w - - 2 37', mate: 2, first: ['a2a8'], replies: { a2a8: 'c6c8' } },
  { id: 'g20', fen: '1rr2nk1/5pp1/p7/4nb2/P1p5/1pq1b2P/3RK3/8 b - - 3 40', mate: 2, first: ['c3d2'], replies: { c3d2: 'e2f1' } },
  { id: 'g21', fen: '6kr/1Q6/1N2p1np/5pp1/Q2PB3/4B3/1P3PPP/4R1K1 w - - 3 29', mate: 2, first: ['a4e8'], replies: { a4e8: 'g6f8' } },
  { id: 'g22', fen: '4k2r/1Q1n2b1/2Bp4/1P4n1/1P1P3N/6P1/5P2/1K5R w - - 7 43', mate: 2, first: ['b7d7'], replies: { b7d7: 'e8f8' } },
  { id: 'g23', fen: '2r5/3bk2p/1Q3p2/6pN/2pp4/1P1B1P2/P1PBK1PP/R6R w - - 2 29', mate: 2, first: ['b6f6'], replies: { b6f6: 'e7e8' } },
  { id: 'g24', fen: '8/1Bk5/3r2pp/1pp5/5pQ1/6N1/1PP2PPP/R5K1 w - - 2 31', mate: 2, first: ['g4c8'], replies: { g4c8: 'c7b6' } },
  { id: 'g25', fen: '2r4k/1r1nN1pp/1pQ5/p1p1pp2/4P3/2BP4/PP1K1PPP/R4B1R w - - 2 21', mate: 2, first: ['c6c8'], replies: { c6c8: 'd7f8' } },
  { id: 'g26', fen: '2Q5/6B1/8/1kpP4/p3PPK1/P7/8/7R w - - 2 59', mate: 2, first: ['h1b1'], replies: { h1b1: 'b5a5' } },
  { id: 'g27', fen: 'r4k2/pp2pBbr/3p2Qp/4Bb1p/1p6/8/7K/1R4R1 w - - 0 33', mate: 2, first: ['e5g7'], replies: { e5g7: 'h7g7' } },
  { id: 'g28', fen: '7k/8/3R2P1/5R2/3P2Pp/5K1P/2P5/8 w - - 3 67', mate: 2, first: ['f5f7'], replies: { f5f7: 'h8g8' } },
  { id: 'g29', fen: '8/4k1p1/1B6/3P1Q2/P6p/7K/1P6/8 w - - 1 57', mate: 2, first: ['f5e6'], replies: { f5e6: 'e7f8' } },
  { id: 'g30', fen: 'R7/2p1k3/7b/3p3Q/1P2p3/3PP1P1/1P1N3P/2B1KR2 w - - 1 31', mate: 2, first: ['h5e8'], replies: { h5e8: 'e7d6' } },
  { id: 'g31', fen: '4rk2/5P1p/1Bp2p2/2Pp4/P2P2QP/RB3P2/4q1P1/5RK1 w - - 1 44', mate: 2, first: ['g4g8'], replies: { g4g8: 'f8e7' } },
  { id: 'g32', fen: '2k1r3/1pp2pB1/p2R4/P2Pp2r/1P2Pnq1/4Q3/2P5/1N3K2 b - - 0 37', mate: 2, first: ['h5h1'], replies: { h5h1: 'e3g1' } },
  { id: 'g33', fen: '6k1/1ppb4/3r3p/p7/8/2q5/P1P1KNp1/5R2 b - - 1 46', mate: 2, first: ['d6d2'], replies: { d6d2: 'e2e1' } },
  { id: 'g34', fen: '8/1R3p2/5k1P/1N1pN3/3P3R/r1P1B3/1PK1BPP1/8 w - - 3 35', mate: 2, first: ['b7f7'], replies: { b7f7: 'f6e6' } },
  { id: 'g35', fen: '3k1b2/q7/3Pp3/4Pp2/pP3PPR/P7/1K4P1/2r5 b - - 4 47', mate: 2, first: ['a7e3'], replies: { a7e3: 'g2g3' } },
  { id: 'g36', fen: '1r3k2/5q1p/p1p5/5p1p/P4P1P/1P3B2/2KR2P1/8 b - - 1 42', mate: 2, first: ['f7b3'], replies: { f7b3: 'c2c1' } },
  { id: 'g37', fen: 'r3k2r/1p4pp/2p1P3/p4p2/3Q2nP/1q1n1NP1/PPp2PK1/R1B2R2 w kq - 2 22', mate: 2, first: ['d4d7'], replies: { d4d7: 'e8f8' } },
  { id: 'g38', fen: '3r1r2/1k3n1p/4b3/1P2p2P/4P3/2pn1PK1/6B1/R1B2N1r b - - 1 32', mate: 2, first: ['f8g8'], replies: { f8g8: 'c1g5' } },
  { id: 'g39', fen: '6R1/Pk2P3/3p3p/R1pP4/7P/4pp2/7Q/3K4 w - - 2 57', mate: 2, first: ['a7a8q'], replies: { a7a8q: 'b7c7' } },
  { id: 'g40', fen: 'B3k2r/2pnppb1/1p6/p7/3P2b1/P3qP2/1P3QP1/RNR3K1 b k - 1 24', mate: 2, first: ['e3c1'], replies: { e3c1: 'f2e1' } },
  { id: 'g41', fen: '3r4/1p1k4/4p1pr/p1Q4p/P1pPPP1P/2P2P2/4B2R/1R2NK2 w - - 1 35', mate: 2, first: ['b1b7'], replies: { b1b7: 'd7e8' } },
  { id: 'g42', fen: 'Q3n3/8/1k4b1/2p3B1/p6P/2p1PP2/2P2bR1/5B1K w - - 1 48', mate: 2, first: ['g5d8'], replies: { g5d8: 'e8c7' } },
  { id: 'g43', fen: '2R5/p1r4p/bp2P3/5p2/k7/6P1/4r3/6K1 b - - 1 52', mate: 2, first: ['c7c8'], replies: { c7c8: 'g3g4' } },
  { id: 'g44', fen: '7k/6b1/6Q1/6n1/qpB2PR1/p3P2P/P4P1K/8 w - - 8 58', mate: 2, first: ['g4h4'], replies: { g4h4: 'g5h7' } },
  { id: 'g45', fen: '8/4Q3/4p2k/7p/2B2P1P/2P1K3/1rr5/8 w - - 11 66', mate: 2, first: ['e7f8'], replies: { e7f8: 'h6h7' } },
  { id: 'g46', fen: '7k/4R3/2pp1q2/5N2/2P3Q1/8/pP3PP1/R5K1 w - - 2 43', mate: 2, first: ['e7e8'], replies: { e7e8: 'f6f8' } },
  { id: 'g47', fen: '5r2/2R1qkp1/1p1n4/5p2/p2N1P2/P5K1/7Q/7b b - - 0 41', mate: 2, first: ['d6e4'], replies: { d6e4: 'g3h3' } },
  { id: 'g48', fen: '3k4/3P1p2/5P1p/2r3P1/8/2R5/4KP2/3R4 w - - 2 43', mate: 2, first: ['c3c5'], replies: { c3c5: 'h6h5' } },
  { id: 'g49', fen: '8/5pkp/P5P1/8/P4P2/5qp1/8/2N3K1 b - - 0 57', mate: 2, first: ['f3f2'], replies: { f3f2: 'g1h1' } },
  { id: 'g50', fen: '3k1r2/1Q3p2/p3p1pp/P1b5/1P6/3P3P/3P1PP1/2R3K1 w - - 1 28', mate: 2, first: ['c1c5'], replies: { c1c5: 'e6e5' } },
  { id: 'g51', fen: '8/8/p7/5N1P/1P6/2k5/K1n5/6r1 b - - 2 48', mate: 1, first: ['g1a1'] },
  { id: 'g52', fen: '6RQ/8/4p1N1/5k2/P7/1P5P/r5PK/8 w - - 1 62', mate: 1, first: ['h8e5'] },
  { id: 'g53', fen: '8/k2rR2p/2QB4/1p5P/pP1P4/P7/5P2/5K2 w - - 3 38', mate: 1, first: ['e7d7'] },
  { id: 'g54', fen: '8/k1N4p/5P1P/8/5P2/1Q6/2PBK1P1/5r2 w - - 15 63', mate: 1, first: ['d2e3'] },
  { id: 'g55', fen: '4k2r/p2b1ppp/2N5/3pp3/8/P1P1n1b1/1P5P/R1Bq1NKR b k - 2 25', mate: 1, first: ['d1f1'] },
  { id: 'g56', fen: '4r3/p1p3pk/1p4p1/P2p3p/5P1P/4nP2/2Pq4/6K1 b - - 1 30', mate: 1, first: ['d2g2'] },
  { id: 'g57', fen: 'r2qkb2/1pp1np2/p1np4/3N2pr/2P1P1b1/4BN1R/PP4P1/R2QKB2 w Qq - 2 15', mate: 1, first: ['d5f6'] },
  { id: 'g58', fen: 'r4rk1/2p2ppp/2b1pn2/p2p4/P2PnPq1/3BPN2/2PbK2P/1N1Q3R b - - 2 21', mate: 1, first: ['g4g2'] },
  { id: 'g59', fen: '1k6/R7/6p1/1N1B1pP1/pP1B1P2/3P3p/1P5P/4K3 w - - 8 46', mate: 1, first: ['a7a8'] },
  { id: 'g60', fen: '8/k7/4p3/Np1Q2P1/1P1b1p2/P1PBrR2/6P1/3R2K1 w - - 1 37', mate: 1, first: ['d5b7'] },
  { id: 'g61', fen: '7k/6pp/p4q1n/1pp4P/1P6/K1n1P3/2P2p2/1r3B2 b - - 3 52', mate: 1, first: ['c5b4'] },
  { id: 'g62', fen: '4rbk1/p4ppp/5P2/1Q1p4/P1p2P2/2P1q2r/6K1/1R3B2 b - - 0 32', mate: 1, first: ['e3g3'] },
  { id: 'g63', fen: '2k3r1/ppp1nppp/7P/3q4/1P2R1b1/6r1/P4b1K/1R6 b - - 0 30', mate: 1, first: ['d5h5'] },
  { id: 'g64', fen: '3k2n1/6pp/np6/p5P1/P6P/1P1R3K/6r1/3q2r1 b - - 1 43', mate: 1, first: ['d1d3'] },
  { id: 'g65', fen: '8/p2r2k1/6b1/Pp3RP1/1P5p/8/1r6/5K2 b - - 3 62', mate: 1, first: ['d7d1'] },
  { id: 'g66', fen: '5r2/pp6/1P1kp3/3p2P1/1n1p4/3P4/7r/3K4 b - - 2 42', mate: 1, first: ['f8f1'] },
  { id: 'g67', fen: '2R5/8/b3p3/4P3/p7/k1B3P1/3P4/KR6 w - - 3 59', mate: 1, first: ['c3b4'] },
  { id: 'g68', fen: 'b5k1/8/p2b3q/2p5/P2p4/4P3/4K3/2r4B b - - 1 42', mate: 1, first: ['h6e3'] },
  { id: 'g69', fen: '5k2/2R1p3/7p/3rbppP/8/p6K/5PP1/5q2 b - - 8 42', mate: 1, first: ['f1h1'] },
  { id: 'g70', fen: '4Rb1k/5Q2/2p2p1p/6pB/1p4P1/p4P2/P1P4P/1K4B1 w - - 0 46', mate: 1, first: ['e8f8'] },
]

export const DAILY_REWARD = { coin: 'USDT', amount: 25 }
/** бонус за всеки 7-и пореден ден */
export const STREAK_BONUS = { coin: 'USDT', amount: 50, every: 7 }

/** колко дни е поредицата сега (0, ако е прекъсната – не е решено нито днес, нито вчера) */
export function liveStreak(st) {
  if (!st?.last) return 0
  const y = new Date()
  y.setDate(y.getDate() - 1)
  return st.last === todayKey() || st.last === todayKey(y) ? st.n : 0
}

/** нова поредица: продължава, ако последно е решено вчера */
export function nextStreak(st, today = todayKey()) {
  const s = { n: 0, best: 0, last: null, ...(st || {}) }
  if (s.last === today) return s
  const y = new Date()
  y.setDate(y.getDate() - 1)
  const n = s.last === todayKey(y) ? s.n + 1 : 1
  return { n, best: Math.max(s.best || 0, n), last: today }
}

/** днешна дата YYYY-MM-DD (местно време) */
export function todayKey(d = new Date()) {
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}
/** предизвикателството за деня (сменя се всеки ден) */
export function dailyPuzzle(d = new Date()) {
  const day = Math.floor(new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() / 86400000)
  return PUZZLES[((day % PUZZLES.length) + PUZZLES.length) % PUZZLES.length]
}
