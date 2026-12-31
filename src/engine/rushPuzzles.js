/**
 * Задачи "мат в 1/2" за „Мат атака“ (генерирани от партии и проверени със Stockfish 19 и chess.js).
 * Формат: fen|мат в N|първи ходове (всички верни)|защита след всеки първи ход (мат в 2)
 */
const RAW = `
8/8/pr6/5NrP/1P6/P1k5/2n5/1K6 b - - 2 46|2|g5g1|b1a2
8/8/p7/5N1P/1P6/2k5/K1n5/6r1 b - - 2 48|1|g1a1|
6RQ/8/4p1N1/5k2/P7/1P5P/r5PK/8 w - - 1 62|1|h8e5|
6R1/8/6N1/4p3/PP6/7P/1Q4PK/3k4 w - - 0 69|2|g8c8|e5e4
8/k2rR2p/2QB4/1p5P/pP1P4/P7/5P2/5K2 w - - 3 38|1|e7d7|
8/7p/4NP1P/3Q4/1k3P2/4B3/2P1K1P1/5r2 w - - 9 60|2|e3d2|b4a3
8/k1N4p/5P1P/8/5P2/1Q6/2PBK1P1/5r2 w - - 15 63|1|d2e3|
4k2r/p2b1ppp/2N5/3pp3/8/PqP1n1b1/1P1N3P/R1B3KR b k - 0 24|2|b3d1|d2f1
4k2r/p2b1ppp/2N5/3pp3/8/P1P1n1b1/1P5P/R1Bq1NKR b k - 2 25|1|d1f1|
4r3/p1p3pk/1p4p1/P2p3p/2n2P1P/4BP2/2Pq4/5K2 b - - 4 29|2|c4e3,e8e3|f1g1,c2c3
4r3/p1p3pk/1p4p1/P2p3p/5P1P/4nP2/2Pq4/6K1 b - - 1 30|1|d2g2|
r2qkb2/1pp1np2/p1np4/3N2pr/2P1P1b1/4BN1R/PP4P1/R2QKB2 w Qq - 2 15|1|d5f6|
r4rk1/2p2ppp/2b1pn2/p2p4/P2PnPq1/3BPN2/2PbK2P/1N1Q3R b - - 2 21|1|g4g2|
r4rk1/2p2ppp/2b1pn2/p2p4/P2PnPq1/2PBbN2/4K2P/1N1Q3R b - - 0 22|2|g4g2|e2e1
5k2/8/3B2p1/1r2p1P1/2p1P2p/7P/K7/3r4 b - - 5 62|2|d1d6|a2a1
3k4/R7/2B3p1/5pP1/pP3P1p/3p4/1P2PB1P/3NK3 w - - 0 41|2|f2b6|d8c8
1k6/R7/6p1/1N1B1pP1/pP1B1P2/3P3p/1P5P/4K3 w - - 8 46|1|a7a8|
8/k7/4p3/Np1Q2P1/1P1b1p2/P1PBrR2/6P1/3R2K1 w - - 1 37|1|d5b7|
2kr4/1p3p2/7r/p2P3p/1PP5/5bn1/3P1P2/B3K2R b - - 1 34|2|d8e8|a1e5
5k2/n1p3p1/pr1P4/P4rBp/5Q1P/1p1K4/1P3PP1/3RR3 w - - 1 37|2|f4f5|f8g8
7k/6pp/p4q1n/1pp4P/1P6/K1n1P3/2P2p2/1r3B2 b - - 3 52|1|c5b4|
4rbk1/p4ppp/5P2/1Q1p4/P1p2P2/2P1q2r/6K1/1R3B2 b - - 0 32|1|e3g3|
2k3r1/ppp1nppp/7P/3q4/1P2R1b1/6r1/P4b1K/1R6 b - - 0 30|1|d5h5|
3k2n1/6pp/np6/p5P1/P6P/1P1R3K/6r1/3q2r1 b - - 1 43|1|d1d3|
8/p2r2k1/6b1/Pp3RP1/1P5p/8/1r6/5K2 b - - 3 62|1|d7d1|
8/pp4R1/2nkp3/P2pp3/1PRb2Pr/3P1r2/4K3/8 b - - 1 34|2|f3f2|e2d1
5r2/pp6/1P1kp3/3p2P1/1n1p4/3P4/7r/3K4 b - - 2 42|1|f8f1|
6k1/p4p1p/1N6/PP1n3p/R3pb2/8/2rp4/3K4 b - - 1 52|2|d5e3|d1e2
2R5/8/b3p3/4P3/p7/k1B3P1/3P4/KR6 w - - 3 59|1|c3b4|
3br1k1/pp1Q2p1/6Np/5p1P/3P4/P4K2/1P3BP1/2R4R w - - 3 27|2|d7e8|g8h7
2R2Q2/pp4pk/6Np/5p1P/3P4/P4K2/1P3BP1/6R1 w - - 1 31|1|f8h8,f8g8|
b5k1/8/p2b3q/2p5/P2p4/4P3/8/1rR1K2B b - - 0 41|2|h6e3,b1c1|e1d1,e1f2
b5k1/8/p2b3q/2p5/P2p4/4P3/4K3/2r4B b - - 1 42|1|h6e3|
2b4r/4nkpp/1pq2p2/2bp2P1/r3R2P/5PK1/3B4/3q4 b - - 1 32|2|d1g1|g3f4
5k2/2R1p3/7p/3rbppP/8/p6K/5PP1/5q2 b - - 8 42|1|f1h1|
5k2/4p3/2R4p/3r1ppP/8/p1b3K1/5PP1/7q b - - 12 44|2|d5d3|f2f3
7k/5Q2/2p2p1p/1p4pB/pb4P1/2q2P2/P1P4P/1K2R1B1 w - - 3 38|2|e1e8|b4f8
4Rb1k/5Q2/2p2p1p/6pB/1p4P1/p4P2/P1P4P/1K4B1 w - - 0 46|1|e8f8|
r3k1n1/pp2bp2/5p2/2PPn1P1/3P4/P3Pb2/3Nq2r/RK6 b q - 1 25|2|e2d2|a3a4
r3k1n1/pp2bp2/5pn1/P1Pb2P1/3P4/2q1P3/3N3r/R2K4 b q - 6 30|1|c3d2|
4Q3/2p5/7k/1prB1R2/1P3P1P/7P/5K2/8 w - - 1 48|2|f5h5,e8h8|h6g7,h6g6
8/4Q3/7k/2Pp2R1/1p3P1P/7P/5K2/8 w - - 0 51|1|e7g7|
4Nr2/3k3p/6p1/4K1P1/1P6/3q4/8/R6R b - - 1 45|1|f8f5|
q6r/1R2nkpp/3B4/2N5/2P2p2/3B4/p4PPP/R3Q1K1 w - - 2 32|2|e1e7|f7g8
1B3k1r/1R6/4Q2p/1qN3p1/2P5/3B1pP1/p4P1P/R5K1 w - - 6 39|1|e6f7,b8d6|
6k1/5pp1/1pr5/6Pp/1B2Q3/1PN1P1P1/R7/R5K1 w - - 2 37|2|a2a8|c6c8
R1r3k1/5pp1/1p6/6Pp/1B2Q3/1PN1P1P1/8/R5K1 w - - 4 38|1|a8c8|
1rr2nk1/5pp1/p7/4nb2/P1p5/1pq1b2P/3RK3/8 b - - 3 40|2|c3d2|e2f1
1rr2nk1/5pp1/p7/P3nb2/2p4P/1p4q1/3bK3/8 b - - 0 42|1|g3e1|
6k1/3qR2p/6pQ/8/2Pn4/3P3B/P4P1P/3R3K w - - 1 41|1|h6g7|
5kr1/5p2/p4N2/P2P2p1/2pQ4/3q1P2/5P2/2n1K2R b - - 2 41|1|d3e2|
2r2k1r/1p1b4/4p1Q1/p2pB3/P7/1P2RPP1/6K1/4R3 w - - 3 39|1|e5d6|
6kr/1Q6/1N2p1np/5pp1/Q2PB3/4B3/1P3PPP/4R1K1 w - - 3 29|2|a4e8|g6f8
4Q2r/1Q2n2k/1N2p2p/5pp1/3PB3/4B3/1P3PPP/4R1K1 w - - 7 31|1|b7e7,e8f7|
4k2r/1Q1n2b1/2Bp4/1P4n1/1P1P3N/6P1/5P2/1K5R w - - 7 43|2|b7d7|e8f8
Q7/3B1k1r/3pR3/1P3N2/1P1b4/6P1/5P2/1K6 w - - 4 48|1|a8e8|
2r5/3bk2p/1Q3p2/6pN/2pp4/1P1B1P2/P1PBK1PP/R6R w - - 2 29|2|b6f6|e7e8
2rk4/Q7/5N2/6pp/2Pp4/3B1P2/P1RBK1PP/R7 w - - 0 34|1|a7d7|
8/1Bk5/3r2pp/1pp5/5pQ1/6N1/1PP2PPP/R5K1 w - - 2 31|2|g4c8|c7b6
3k4/R7/6pp/2pr4/2P1BQ2/1p4N1/1P3PPP/5K2 w - - 5 37|1|f4b8,f4f8|
2r4k/1r1nN1pp/1pQ5/p1p1pp2/4P3/2BP4/PP1K1PPP/R4B1R w - - 2 21|2|c6c8|d7f8
2Q2n1k/1r4pp/1p1N4/2p1p3/p3p3/2BP4/PP1K1PPP/R4B1R w - - 2 24|1|c8f8|
2Q5/6B1/8/1kpP4/p3PPK1/P7/8/7R w - - 2 59|2|h1b1|b5a5
8/6B1/3PP3/2Q2P2/p3k1K1/P7/8/6R1 w - - 1 69|1|c5d4|
r4k2/pp2pBbr/3p2Qp/4Bb1p/1p6/8/7K/1R4R1 w - - 0 33|2|e5g7|h7g7
6rk/p3p1R1/1p5p/4B2p/4B3/1p6/7K/5R2 w - - 0 41|1|g7h7|
7k/8/3R2P1/5R2/3P2Pp/5K1P/2P5/8 w - - 3 67|2|f5f7|h8g8
7k/3R1R2/6P1/8/3P2Pp/5K1P/2P5/8 w - - 7 69|1|f7f8,d7d8|
r6k/p1p3p1/2n5/4pq1P/P4Bb1/2P3P1/2P3K1/3r4 b - - 0 31|2|f5c2,f5e4|f4d2,g2h2
3nr3/p1p4k/7p/P3Bq2/2P3b1/6P1/2P3K1/3r4 b - - 0 35|1|f5c2|
8/4k1p1/1B6/3P1Q2/P6p/7K/1P6/8 w - - 1 57|2|f5e6|e7f8
5k2/P2Q4/1B6/3P2p1/6K1/7p/1P6/8 w - - 3 70|1|a7a8q,a7a8r|
1k6/1p3p2/8/pPqrpb2/4P1pr/4B3/1Qn1K3/2R2BN1 b - - 2 31|1|c5e3|
3k3r/2n2p2/2p4p/r2p1b1P/1p1P1b1q/3p1P2/P6Q/6RK b - - 5 37|1|h4h2|
R7/2p1k3/7b/3p3Q/1P2p3/3PP1P1/1P1N3P/2B1KR2 w - - 1 31|2|h5e8|e7d6
7k/3R4/6p1/4p2p/4Pp2/B4P2/1Q4P1/5K2 w - - 3 42|1|b2b8|
4rk2/5P1p/1Bp2p2/2Pp4/P2P2QP/RB3P2/4q1P1/5RK1 w - - 1 44|2|g4g8|f8e7
k7/6Q1/P1p2p2/2Pp3p/3P3P/RB3P2/4R1PK/8 w - - 3 58|1|g7b7,e2e8|
2k1r3/1pp2pB1/p2R4/P2Pp2r/1P2Pnq1/4Q3/2P5/1N3K2 b - - 0 37|2|h5h1|e3g1
2k1r3/1pp2pB1/p2R4/P2Pp3/1P2Pn2/8/2P3q1/1N2K1Qr b - - 4 39|1|h1g1,g2e2|
7R/p7/Pk6/6rp/8/2q5/8/7K b - - 5 64|1|c3h3|
r1bq1knr/npp3p1/4p1Qp/p3N3/3P4/b1N5/PPP2PPP/R1B1KB1R w KQ - 6 11|1|g6f7|
6k1/1ppb4/3r3p/p7/8/2q5/P1P1KNp1/5R2 b - - 1 46|2|d6d2|e2e1
8/1R3p2/5k1P/1N1pN3/3P3R/r1P1B3/1PK1BPP1/8 w - - 3 35|2|b7f7|f6e6
8/5p2/1R5P/1N1pNk2/3P3R/r1P1B3/1PK1BPP1/8 w - - 5 36|1|e2d3|
3k1b2/q7/3Pp3/4Pp2/pP3PPR/P7/1K4P1/2r5 b - - 4 47|2|a7e3|g2g3
3k1b2/3P4/4p3/4Pp2/pP3PPR/P3q3/1K4P1/2r5 b - - 0 48|1|e3d2|
rRQ5/P5pk/4p2p/7b/3q3N/3p3n/R5PK/8 w - - 1 45|1|c8h8,c8g8|
1r3k2/5q1p/p1p5/5p1p/P4P1P/1P3B2/2KR2P1/8 b - - 1 42|2|f7b3|c2c1
5k2/1B5p/2p5/5p1p/P4P2/1r6/6P1/2KRq3 b - - 3 48|1|e1c3|
r7/1k3p2/pp2Qq2/P1p3bp/2P3pN/3P2B1/1P3PPP/1RR3K1 w - - 1 24|1|e6d7|
8/k1r1Rp2/ppQ5/P1p5/2P3p1/1P1P2Pp/3b3P/5K2 w - - 9 44|2|c6c7,e7c7|a7a8,a7b8
r3k2r/1p4pp/2p1P3/p4p2/3Q2nP/1q1n1NP1/PPp2PK1/R1B2R2 w kq - 2 22|2|d4d7|e8f8
8/2n5/1kp3p1/6P1/8/2r2p1r/5P2/1r2R1K1 b - - 1 70|1|b1e1|
3r1r2/1k3n1p/4b3/1P2p2P/4P3/2pn1PK1/6B1/R1B2N1r b - - 1 32|2|f8g8|c1g5
3r1r2/1k3n1p/4b3/1P2p2P/4PB2/3n1PK1/2p3B1/R4N1r b - - 1 33|1|e5f4|
r2q4/pppk3p/2nbp3/1B1Q1Q2/2P4P/P7/1P1P1P2/RNB1K1N1 w Q - 1 14|1|d5e6,f5e6|
7Q/4k3/1pnRb2B/4pp2/p4RPP/2P2N2/PP3P2/1B4K1 w - - 3 34|1|h8f8|
7Q/4k3/1pn4B/3bN3/p4RpP/2P5/PP3P2/1B1R2K1 w - - 0 36|2|h8f6,h8f8|e7e8,e7e6
1r6/p4kp1/2n5/P2p4/2PP4/6P1/3q4/K7 b - - 2 46|1|d2a5,d2b2|
r1b2Nk1/3pBrb1/pp4B1/2pPnn1Q/P3R3/2N4P/1PP3p1/R5K1 w - - 8 29|1|h5h7|
k7/P3P1R1/3p3p/R1pP4/7P/4pp2/7Q/3K4 w - - 0 56|1|e7e8r,e7e8q|
6R1/Pk2P3/3p3p/R1pP4/7P/4pp2/7Q/3K4 w - - 2 57|2|a7a8q|b7c7
8/2k5/n3QRp1/2P5/1p2P3/3K2p1/1P4BP/r1B5 w - - 0 34|2|e6e7,f6f7|c7c8,c7d8
5R2/4k3/n1Q3p1/2P5/1p2P3/3K2p1/1P4BP/r1B5 w - - 4 36|1|c6d6,c6e8|
2R2N2/6bp/1R6/3p1p2/k4B2/2r5/5PPP/5K2 w - - 21 51|1|c8a8|
B3k2r/2pnppb1/1p6/p7/3P2b1/P3qP2/1P3QP1/RNR3K1 b k - 1 24|2|e3c1|f2e1
3r4/1p1k4/4p1pr/p1Q4p/P1pPPP1P/2P2P2/4B2R/1R2NK2 w - - 1 35|2|b1b7|d7e8
5k2/1R6/8/5P2/P1PPP2Q/3NKP1p/7R/8 w - - 5 63|1|h4d8,h4h8|
4k2n/b7/P1nB2r1/1B2p3/4b3/2P5/4K3/R5r1 b - - 3 43|1|g6g2|
1b1k4/R7/7P/1Pp2R2/1p2p2P/1P6/4P1K1/8 w - - 1 56|1|f5f8|
6RQ/8/3k4/Q7/1p2pb1P/1p6/4P1K1/8 w - - 2 67|2|a5b6,h8f6|d6e7,d6d7
1r2nk2/p1n4Q/2pr4/3b2BP/8/b1p4P/2P1PP2/4KBR1 w - - 2 28|1|g5e7|
Q3n3/8/1k4b1/2p3B1/p6P/2p1PP2/2P2bR1/5B1K w - - 1 48|2|g5d8|e8c7
2r4k/1b4p1/B2p3p/8/1P1p1pPq/PQ2rP2/3K2RP/2RN4 b - - 0 35|1|h4e1|
8/p6p/bp4R1/4Pp2/Pk6/4r1P1/2r5/6K1 b - - 1 49|1|e3e1|
2R5/p1r4p/bp2P3/5p2/k7/6P1/4r3/6K1 b - - 1 52|2|c7c8|g3g4
7k/6b1/6Q1/8/qpB1nP2/p3P2P/P4P1K/6R1 w - - 6 57|1|g6g7|
7k/6b1/6Q1/6n1/qpB2PR1/p3P2P/P4P1K/8 w - - 8 58|2|g4h4|g5h7
8/4Q3/4p2k/7p/2B2P1P/2P1K3/1rr5/8 w - - 11 66|2|e7f8|h6h7
7k/4R3/2pp1q2/5N2/2P3Q1/8/pP3PP1/R5K1 w - - 2 43|2|e7e8|f6f8
5r2/2R1qkp1/1p1n4/5p2/p2N1P2/P5K1/7Q/7b b - - 0 41|2|d6e4|g3h3
5n2/8/2k3pp/8/1P5K/2r5/4r3/8 b - - 0 64|1|e2e4|
r4k2/3QR3/1R6/p1B5/5P2/2Pp1NP1/5K2/5B2 w - - 0 41|1|e7g7,e7e8|
8/2Q5/6k1/3R1p1p/3P1P2/P1p3P1/4PK2/2R5 w - - 3 50|1|d5d6|
3R4/8/1Q6/5p1k/3P1P1p/P1p3P1/4PK2/2R5 w - - 2 52|2|d8h8,f2f3|h5g4,c3c2
r4k2/5rp1/8/pb1P1N2/8/1PK4P/5q2/8 b - - 6 39|1|a8c8,f7c7|
3k4/3P1p2/5P1p/2r3P1/8/2R5/4KP2/3R4 w - - 2 43|2|c3c5|h6h5
8/2Q2p2/k4P2/3R4/8/5P2/5K2/7q w - - 12 66|1|d5a5|
8/5pkp/P5P1/8/P4P2/5qp1/8/2N3K1 b - - 0 57|2|f3f2|g1h1
8/6kp/P5p1/P7/5P2/6p1/5q2/2N4K b - - 2 59|1|f2h2,f2f1|
3k1r2/1Q3p2/p3p1pp/P1b5/1P6/3P3P/3P1PP1/2R3K1 w - - 1 28|2|c1c5|e6e5
3k1r2/1Q3p2/p3p3/P1R3pp/1P6/3P3P/3P1PP1/5K2 w - - 0 30|1|c5c8|
r5k1/6p1/Ppn4p/2qp3P/2p5/2Ppp1P1/8/1NK1Br2 b - - 2 35|2|c5b5|g3g4
rn6/1N1k1pp1/p3p2p/1NQnq3/3P4/6P1/PP3P1P/2R2RK1 w - - 0 28|2|c5c8|d7e7
r1b2rk1/p7/3bP3/1pnPqppN/P1p3P1/1nN1P2P/1P1BBP2/R2QR1K1 b - - 3 21|2|e5h2|g1f1
5Q1r/rpk3pp/1qP2p2/4pN2/6P1/2NBPb2/2P2K1P/2B4R w - - 1 31|2|f8d6|c7c8
5R2/2k1p3/p5pp/2p4P/1p1bPK2/r5P1/q7/8 b - - 3 54|2|a2f2|f4g4
7N/3k3p/4pp2/p1pq4/P3Q3/2P5/4r2P/4R2K b - - 5 32|2|d5e4|h1g1
6k1/7p/8/2B2ppQ/p1N5/P1P4P/6PK/1R6 w - - 0 34|2|b1b8,b1b7|g8g7,f5f4
5k2/Q1q4p/8/4pNpP/2B1P3/PP6/2P2PP1/3K3R w - - 2 43|2|a7a8,a7c7|c7b8,g5g4
r6r/p4k2/8/1p4Q1/P2B1PP1/5q2/1PPK4/R6r b - - 9 40|2|h8h2|d4f2
1B4k1/4Qn2/4B3/3P1p1P/p2P4/P4N2/1P2KP1P/R1R5 w - - 0 36|2|e7f7|g8h8
1k6/1bp2Q1p/pp6/8/1P2NB2/2P4P/PKP2PP1/3r3R w - - 0 25|2|f7c7|b8a7
7r/pp1k2pp/2bq4/2b2p2/3Q4/5B1P/PP6/6K1 b - - 3 39|2|d6d4|g1f1
3r2k1/q7/4p2p/4P2P/Pp3p1P/1P3P2/r3b2K/8 b - - 1 48|2|a7f2|h2h3
rn3rk1/1ppnbppp/p7/3PN3/2b2P2/R1N4P/1PPP2P1/2BQK2R b K - 0 15|2|e7h4|g2g3
Q7/8/7P/1k2P1R1/1p1PB3/1pp1p3/4P3/3K4 w - - 4 52|2|e5e6,a8c6|b5b6,b5a5
r1bq4/1p1n1p1k/2r3pN/p2p3p/P3n3/3pP1bP/RP1B2P1/5K2 b - - 7 27|2|e4d2|f1g1
5r1k/4nppB/bp2p3/P2pP3/3P4/P5P1/3q3P/6K1 b - - 6 34|2|d2e1|g1g2
8/4nppk/b3p3/p2p3P/6P1/P1r5/4q3/7K b - - 4 42|1|c3c1|
1r4k1/2p5/4p1p1/Pp2P3/1K2Q3/5r1R/4q2P/8 b - - 5 44|2|e2e4|b4c5
1r4k1/2p5/4p1p1/PpK1P3/4q3/5r1R/7P/8 b - - 1 45|1|e4c4|
2b1kr2/1p5p/4pb2/5p2/P2PqPpP/8/2r5/2R2RK1 b - - 9 44|1|e4g2|
2b1kr2/1p5p/4pb2/5p2/P2P1PpP/4q3/2r5/2R2R1K b - - 11 45|2|e3h3|h1g1
2Q4r/p2pk2p/1p1bn3/5p1q/Q1P5/3B1N2/1P3P1P/3RRK2 w - - 1 28|2|a4d7|e7f6
7r/Q5Qp/1p1bp3/5p1k/2P5/3B1N2/1P2KP1P/5R2 w - - 3 34|1|a7f7,g7g5|
3r4/1pq3pp/4k3/2b1p2n/4Pp2/2R4P/6P1/2q1R2K b - - 1 38|2|c1e1|h1h2
3r4/1pq3pp/4k3/2b1p2n/4Pp2/2R4P/6PK/4q3 b - - 1 39|1|e1g1|
2R5/4k3/3p4/B3P1rp/P7/PQ2P1P1/6R1/4KB2 w - - 5 42|2|c8c7|e7f8
5k2/2R5/3p4/B3P1rp/P7/PQ2P1P1/6R1/4KB2 w - - 7 43|1|b3b8,b3f7|
2k4r/p3n3/Ppp2p2/4p2p/P3P2P/b1N3q1/2P5/K5Nb b - - 3 31|2|g3c3|a1b1
2k4r/p3n3/P1p2p2/Pp2p2p/1b2P2P/2P5/2q5/K6b b - - 2 36|1|b4c3|
r1b3k1/5pp1/p1q2Q1p/8/p2p1P2/P7/1PP1r1PP/R2K3R b - - 1 23|1|c6c2|
8/2Pb1ppk/p7/3R4/p4Pq1/P2p2p1/1r5P/5RK1 b - - 3 41|2|g3h2|g1h1
5k2/8/p1P1b3/2P4r/p3Kp2/P7/4p3/5r2 b - - 0 55|2|h5d5|c6c7
5k2/8/p1P1b3/2P4r/p4p2/P3q3/2K5/5r2 b - - 3 57|1|h5h2|
7k/5R2/2P1P2p/7P/8/5p2/K1B5/8 w - - 6 66|2|c6c7,e6e7|f3f2,f3f2
6k1/4PR2/2P4p/7P/8/5p2/K1B5/8 w - - 1 67|1|e7e8q|
2Q5/2R5/5k2/7P/P7/4K2B/6p1/8 w - - 0 68|1|c8f5|
4k3/2p1n1p1/1p2Qn2/p2P1pp1/P3R3/7P/5PP1/3R2K1 w - - 0 39|1|e6e7|
r5Q1/p3k1P1/1p1p2pp/2p1P1N1/P3Q3/4BP2/1Pq1N1PP/R4K1R w - - 0 31|1|e4b7|
r6k/2p2ppp/2b1P2n/P1qp4/2P2P2/6bP/R2NN1K1/1rB5 b - - 6 33|2|c5f2|g2h1
r6k/2p2ppp/2b1P2n/P1q5/2p2P2/5NNP/R5K1/2r5 b - - 1 35|1|c5g1|
7R/7R/P1Q1Pk2/2N2p2/3K1P2/8/8/7B w - - 1 66|1|e6e7|
3k4/R7/7P/4BK2/5P2/pp6/8/8 w - - 2 60|2|h6h7|a3a2
2k5/R6P/8/4BK2/5P2/pp6/8/8 w - - 1 61|1|h7h8q,h7h8r|
4B3/8/6Qp/4pp2/6Pk/r7/1N5P/5K2 w - - 1 45|1|g6h5|
5qk1/2pN1p2/p7/5Q2/3p2p1/P2P2Pp/2B2R2/4R1K1 w - - 0 42|2|d7f6|g8g7
4R3/2pN1pkq/p7/8/3p4/P2P1QPp/2B2R2/6K1 w - - 5 45|1|f3f6|
8/1p3pk1/8/p1pn2p1/P6p/1K1R3P/5R2/2q5 b - - 11 57|2|c5c4|b3a2
8/5pk1/8/pppn2p1/P6p/K3R2P/5R2/1q6 b - - 1 59|1|b5b4|
1nrk4/5pp1/4p1P1/3pPR2/PQ1P4/1P4B1/4NPK1/7R w - - 1 39|2|b4d6|b8d7
1nr2k2/Q4pp1/4p1P1/3pPR2/P2P4/1P4B1/4NPK1/7R w - - 5 41|1|a7f7,h1h8|
8/B4pk1/p2pb1pp/P3p3/n3K3/R5bP/1r6/3r4 b - - 5 47|2|e6d5|e4e3
r5k1/1p1r1p2/4b1qn/4p3/P1P2P2/4bN2/6PK/1Q3R2 b - - 1 33|2|g6h5|f3h4
r6k/1p1r1p2/4b3/4p2q/P1P2PnN/3Q3K/5bP1/5R2 b - - 9 37|1|h5h4|
6B1/1k2q3/8/p1p5/1P4K1/8/3p4/6nq b - - 0 68|1|h1f3|
4k3/5p2/1BP5/r7/1p3P2/5qP1/3K4/8 b - - 0 50|2|a5a2|d2c1
4k3/5p2/2P5/8/1p3P2/5qP1/r4B2/4K3 b - - 4 52|1|f3e2|
2r4k/7p/3Pr3/1p3p2/pP1K3P/P4P2/2p5/1q6 b - - 2 36|1|b1d1|
3R4/7k/7p/6pq/P1P1p3/1R6/5Q2/6K1 w - - 3 59|2|b3b7|h5f7
6k1/8/5Pp1/p1Qp4/5R2/3N1P2/1P2K2P/3R4 w - - 1 43|2|c5c8,c5e7|g8f7,a5a4
6k1/4Q3/5Pp1/p7/3p1R2/3N1P2/1P2K2P/3R4 w - - 0 44|1|e7g7|
2k5/1pp2b2/r3p3/2Rn4/1P3PB1/2p5/4PP2/4K3 b - - 1 35|1|a6a1|
4k2r/p3bp1p/P4q2/1pr3pQ/2pNb1P1/4P1RP/3PK3/5B2 b k - 1 25|2|e4d3|e2d1
1rq2r2/7k/2p1B3/p1p1bN2/2Q1R3/2P1BP2/PP3P1P/2K5 w - - 0 31|2|e4h4|h7g6
6r1/P1k5/2p5/2p5/8/PP3P2/q7/2K5 b - - 0 56|1|g8g1|
4B3/3R4/2N5/5k2/2Q2p1P/PP3P2/4K1P1/8 w - - 1 59|1|c4f7|
8/8/4k1P1/1Q6/3PB2B/3n1p2/8/2RK3R w - - 3 44|1|b5d5,b5c6|
1r2r2k/2p3p1/p7/1p1P4/3P2n1/P5PP/1P6/Rb4K1 b - - 0 36|2|e8e1|g1g2
1r5k/2p3p1/p7/1p1P4/3P2n1/P5PP/1P4K1/Rb2r3 b - - 2 37|1|b1e4|
3Q4/5k2/2R5/3R3p/P4P1P/8/3p4/5K2 w - - 2 66|1|d5d7|
7R/2kP4/p1r2p2/2B2b1p/P6P/3NP3/2PKBP2/8 w - - 3 60|2|d7d8q|c7b7
r1b4n/1p1pk3/p3p2p/2q5/1nR2P2/KPb4N/6PP/8 b - - 4 34|1|c5a5|
1r6/5k1p/3p1B1Q/1ppP1p2/8/R4KpP/8/4R3 w - - 0 42|1|h6g7|
r4rk1/1P4p1/4p3/3p4/7P/4K2P/1q4P1/N7 b - - 2 38|2|a8a3|a1b3
5rk1/1P4p1/4p3/3p4/7P/rN2K2P/1q4P1/8 b - - 4 39|1|a3b3|
4N3/1r4P1/2p3k1/2P1Rp2/1pBp2P1/1P2p3/8/4K3 w - - 6 45|2|g7g8q|b7g7
4N3/6R1/2p4k/2P2R2/1pB3P1/1P1pp3/8/4K3 w - - 0 48|1|f5h5,f5f6|
8/3pR1pk/1p1p3p/pP1p4/1P5P/1K1n4/5r1B/2r5 b - - 4 38|2|f2b2|b3a4
8/3pR1pk/1p1p3p/1P1p3P/Kp6/2rn4/5r1B/8 b - - 2 40|1|f2a2,c3a3|
7k/5Q2/8/P4p1P/1P6/4BN2/5K2/8 w - - 0 63|1|e3d4|
8/6R1/k6p/1p6/3PB3/p6P/R2K4/8 w - - 1 38|2|a2a3|a6b6
8/6R1/1k5p/1p6/3PB3/R6P/3K4/8 w - - 1 39|1|g7b7|
8/6pk/2n4r/3qr3/p4K2/P1PN2R1/8/8 b - - 1 49|1|d5e4|
8/2p1k3/1p1b4/3p1p2/3K1n2/7p/4r3/8 b - - 5 54|1|d6e5|
6k1/p1p3p1/1q6/1p2p3/1B2b2P/P1K5/1P3rP1/2R2r1R b - - 4 34|1|b6e3|
4r3/2k5/1np5/1P1p1r2/4nb1P/p2R1Q1P/P3K1R1/q6B b - - 2 38|2|e4g3,e4c3|e2f2,e2f2
7k/3b4/3p1P2/6Q1/5p2/5BP1/6KP/8 w - - 1 55|1|g5g7|
4k2r/1p1b1pp1/1r2p3/8/3nP1Qp/P7/2q5/5K2 b k - 0 28|2|b6b1|g4d1
4k2r/1p1b1pp1/4p3/4P3/3n4/P6p/2q5/1r1Q1K2 b k - 2 30|1|b1d1|
3rr1k1/p1n3Pp/7P/P2p1p2/2pp1P2/5KR1/1PPB2P1/4q3 b - - 1 33|1|e1f1,e1e2|
r4rk1/qb1P1pp1/p4P1p/3p4/3NP3/1Pp1B1QN/P3B1PP/R1q2R1K w - - 0 26|1|g3g7|
r7/p7/PpQnk3/4Np1p/3PRP2/B6B/2PP1KPP/2R5 w - - 6 36|1|c6d6|
r4rk1/1b3p2/4pp1p/4p2q/p7/3n3P/1B3PP1/1R3R1K b - - 1 31|2|h5h3|h1g1
r7/5pk1/4p2p/4p1p1/5P2/7K/q7/6r1 b - - 2 51|1|a8a3,a2g2|
6nr/2P2k2/3Bp2p/1P2Pp2/7q/8/2R1B1r1/5K2 b - - 1 45|1|h4f2,h4h1|
r3k3/2P5/1P2p1np/2B1Pp2/8/6r1/3R1K2/1B5q b - - 2 54|2|g3f3,h1g1|f2e2,f2e2
8/p4p1p/3k4/PP6/1P3K2/3p1N1r/3n2r1/3R4 b - - 2 46|1|h3f3|
5Q2/8/4krN1/p1p5/2P5/4b3/6R1/3RK3 w - - 4 44|2|f8e7,f8e8|e6f5,e6f5
6Q1/8/5rN1/p1p2k2/2P5/4b3/6R1/3RK3 w - - 6 45|1|g8d5|
2R2b1r/4kpp1/1p2pn2/1B1pP2p/3P3P/7N/1B3nP1/RNQ1K3 w Q - 1 23|1|b2a3|
5k2/p4p2/3N2p1/1r5p/8/P4P2/7q/4K3 b - - 3 38|1|b5b1|
1rk3r1/4RNpp/1n6/Q2p1R2/Pp6/1P4bP/2P3P1/3K4 w - - 5 38|2|a5c5,a5a6|g3c7,b8b7
1rk3r1/2b1RNpp/1n6/2Qp1R2/Pp6/1P5P/2P3P1/3K4 w - - 7 39|1|e7c7,c5c7|
r7/5p1k/2NP2p1/p5P1/P1pQB2p/P3P2P/2P2R2/R3K3 w Q - 1 29|2|f2f7|h7g8
8/4NR2/r1BP2pk/p5p1/P1pQ3p/P3P2P/2P5/R3K3 w Q - 2 33|1|d4h8|
1k6/5p2/4pn1p/5q2/p1QPP3/b4pPP/Pr3P2/3RKR2 b - - 2 37|2|f5e4|c4e2
1r2Q3/6k1/R5p1/2p1np1p/2B2P2/b1Q1P3/6r1/5N1K w - - 2 39|2|c3e5|g7h7
1r5k/4Q3/R5p1/2p1np1p/2B2P2/b1Q1P3/6r1/5N1K w - - 4 40|1|c3e5|
8/1p3QRR/r2k1Bp1/1p2p3/1Pp1n3/P1P3p1/B7/6K1 w - - 4 43|1|f7d7|
r1b1N1k1/1r4PN/1p2p1Q1/p1p5/3p4/P1PP3R/1P4P1/4R1K1 w - - 0 31|1|h7f6,e8f6|
r7/3k1p2/4pP1p/1p5p/8/6P1/7K/2q5 b - - 0 51|2|a8a2|h2h3
r7/3k1p2/4pP1p/1p5p/8/6P1/3q4/7K b - - 2 52|1|a8a1|
4r3/4k2p/6p1/p1Pr1p2/4N3/5PPP/1K6/3q4 b - - 1 47|2|e8b8|b2c3
1r6/7p/4k1p1/p1Pr1p2/8/K1N2PPP/8/3q4 b - - 5 49|1|d1b3|
8/6k1/1R6/3R4/4Bp1p/1Np4P/2K5/8 w - - 4 71|2|d5d7|g7h8
5k1r/pp3p2/4b1p1/2b1p2p/5n1P/P7/1P4PR/3rQK2 b - - 3 30|1|e6c4|
8/8/8/1pK4k/1P6/B4P2/P5Q1/8 w - - 1 53|2|a3c1,g2g7|h5h4,h5h4
8/8/8/1pK5/1P5k/5P2/PB4Q1/8 w - - 3 54|1|g2g4|
r3r3/2k3pp/P7/p2Q1p2/3Pp2P/P7/1P3PP1/4RRK1 w - - 3 27|2|e1c1|c7b6
2k5/2r5/P7/1Q1P4/1P3P1P/6P1/4p1RK/5r2 w - - 2 67|1|b5e8|
2r1k3/pp3p2/3Q1p2/6B1/1n1P2p1/2p2bP1/1P3P2/3R1K2 w - - 2 33|2|d1e1|f3e2
3k4/8/1P2Q1p1/8/2B1bR1P/4P3/8/6K1 w - - 3 53|1|f4f8|
1n1k4/1b1p4/rP2pP2/6p1/R7/4q3/1PP1B2r/3R1K2 b - - 1 31|1|h2h1,e3f2|
3r4/7k/2p3pP/5r2/1p2qP2/p2N4/1bK5/8 b - - 2 58|1|e4d3|
3r4/7k/6pP/2p2r2/1p2qP2/p2N4/1b1K4/8 b - - 1 59|2|b4b3,e4f3|d2d1,d2c2
k1q1Qbr1/p2Pp1p1/1pr4p/2P5/1n6/2N5/1P3PPP/1K5R w - - 3 33|2|d7c8q,e8c8|c6c8,c6c8
k1r2br1/p2Pp1p1/1p5p/2P5/1n6/2N5/1P3PPP/1K5R w - - 0 34|1|d7c8q|
8/4b3/4k1Pp/1Q3R2/6r1/2K1P3/8/8 w - - 2 60|1|b5d5|
r7/5p1p/1pk1pP1P/6p1/3q1PP1/8/6K1/8 b - - 0 45|2|a8a2|g2f1
8/5p1p/1pk1pP1P/6p1/3q1PP1/8/r7/7K b - - 2 46|1|d4a1,d4d1|
r6k/2P5/8/8/3NPPQP/2PK2R1/8/5R2 w - - 1 56|1|g4g7,g4h5|
3r2r1/6p1/7k/P3pQp1/5p2/1p4P1/4K3/R3n1R1 w - - 0 48|1|g1h1|
4k2r/1b1p1p2/p3nQ1p/n1BP2p1/4r3/1p3N1P/PP3PP1/R3R1K1 w k - 1 22|1|f6e7|
8/1p1b1p1p/1k4p1/8/r1P5/P3b2P/5r2/1K6 b - - 1 42|2|d7f5,a4c4|b1a1,a3a4
8/1p1b1p1p/6p1/2k5/7P/r3b3/5r2/1K6 b - - 0 44|1|d7f5|
5kr1/pq3p2/5P2/1P1Rp1P1/P3Q2p/2P2r1B/4N2P/4K1R1 w - - 1 29|1|d5d8|
4k1r1/pQq2p2/5P2/1P2p1P1/P6p/2P2B1P/4N3/4K1R1 w - - 9 38|2|b7c7|e5e4
q3bk2/6p1/3p2Q1/3P1P2/p2BP2r/1P5p/4BR1P/1R2N1K1 w - - 1 37|1|g6g7|
q3b3/5kp1/3Q4/3P1P2/p2BP2r/1P5p/4BR1P/1R2N1K1 w - - 1 38|2|d6e6|f7f8
8/7p/1P1k2p1/5r2/p1Q5/P3Rp2/5B1P/3B1b1K w - - 11 48|2|c4e6|d6c5
8/2Q1R2p/1P6/3k1rp1/p7/P4p2/5B1P/3B1b1K w - - 0 50|1|c7c5|
5k2/6p1/1p5p/7n/1pP2PqP/4r3/R6K/6R1 b - - 1 38|1|g4h3,e3h3|
3k4/3r4/5P2/2p4p/1P2Pq2/8/pN6/B3KR2 b - - 3 59|1|f4e3,f4d2|
8/2Q5/p1B2k2/5p1p/1P5K/2P5/P5P1/3R1R2 w - - 2 45|2|d1d6|f6e5
6k1/8/8/3p1Q2/P5pp/5P2/6R1/3K4 w - - 1 64|2|g2g4|g8h8
7k/8/8/3p1Q2/P5Rp/5P2/8/3K4 w - - 1 65|1|f5h5|
8/2pk1p2/6r1/p6p/2PpQ3/P2P1R2/1P4r1/R1BK4 w - - 3 34|2|f3f7|d7d8
2R5/5k1p/P2P3P/6R1/4n1p1/5rB1/6bK/2Q1r3 w - - 8 52|2|c1c7|f7e6
6k1/1R5p/P2P3P/8/6p1/2Q3B1/7n/7K w - - 1 58|1|c3c8,c3g7|
r5k1/p3nr1p/Pp1p4/2p3p1/4P1qP/1PP4b/R2P2P1/2B3K1 b - - 1 30|1|g4g2|
2k1r2R/5p2/pQp5/4N3/1b6/2N5/PPP3r1/2K4R w - - 4 29|1|h8e8|
1k2r2R/5p2/Q1p5/4N3/1b6/2N5/PPP3r1/2K4R w - - 1 30|2|h8e8,a6b6|b8c7,b8c8
rnbk2nr/1p2p1bp/p5p1/1BBp1p2/2PPP3/8/PP3PPP/RN1QK1NR w KQ - 0 9|1|c5b6|
4k3/4p2N/3nP1p1/1R6/8/p2Q4/3B2p1/6K1 w - - 0 42|2|b5b8|d6c8
8/pp1k4/P2n1P2/8/K7/7r/8/6r1 b - - 0 58|2|b7b6,g1g4|f6f7,a4a5
8/p2k1P2/Pp1n4/8/K7/7r/8/6r1 b - - 0 59|1|g1g4|
8/1p3p2/4b1k1/7R/5Q2/2P2P2/1P4PK/r2r4 w - - 1 44|1|f4g5,f4h6|
6B1/1k6/8/QppP1P1p/7P/4R3/8/4K3 w - c6 0 53|2|e3e7|b7c8
8/k7/2QP4/3B1P1p/7P/2p1R3/8/4K3 w - - 0 57|1|c6b7|
1r3r1k/4p1bp/6p1/p1p5/P6P/5Bq1/1P6/3R1K2 b - - 7 33|2|f8f3|f1e2
1r5B/3k1p2/3pp1p1/p1b4p/2P5/P3n1N1/1P1QPKR1/R6q b - - 5 27|2|h1g2|f2e1
6K1/4b3/p2k4/1p5q/8/2P1Q2P/P7/8 b - - 5 59|2|h5g6|g8h8
2kr4/1p6/p3p3/P1br3p/2q2P2/8/1P1p4/RK3R2 b - - 3 41|2|d2d1q,d2d1r|f1d1,f1d1
1r6/p2p1Bp1/3Q2Pk/8/6n1/5r2/PP1q4/R6K b - - 6 38|2|f3h3|d6h2
2r2r2/3b1kp1/pp2N2p/3qbP2/P6P/R1p1p3/2P3R1/7K b - - 1 41|2|d5d1|g2g1
R7/4P2k/8/3B1P2/1B6/4N2P/5KP1/8 w - - 3 60|2|e7e8q|h7g7
4k2r/Q7/5p2/2N2PPp/7P/P3Bb1B/2P2P2/3RK1R1 w - - 11 47|2|a7b8,d1d8|e8f7,e8d8
6r1/Qp1k4/1Pp1p2p/1B5n/5p2/4BK2/5P1P/4q3 b - - 1 41|2|e1d1|b5e2
r1b1kb2/pp3p1B/1nnN4/3pq3/3p4/PP2Pp2/R1P3rP/B2Q1R1K b q - 3 19|2|f8d6,e5d6|c2c3,c2c3
6k1/6p1/1p1p2r1/3P3p/r3P3/4qP1P/P1P2R2/1R1K4 b - - 1 35|2|g6g1,a4d4|f2f1,f2d2
2k5/1p2R3/pP4P1/Pb5p/7P/6P1/3R3K/8 w - - 9 50|2|e7c7|c8b8
3R4/4k1pr/p7/3Qp3/8/5NPp/2K2P1P/5B1R w - - 8 35|2|d5d6,d8d7|e7f7,e7f8
8/1p2k1p1/p7/8/3pbP2/P3r3/3K2p1/8 b - - 1 48|2|g2g1q|a3a4
r2k4/1b1p1pp1/4p1n1/N3P3/Pn6/1Q3q2/1P6/1K1R2r1 b - - 0 25|2|f3d1,g1d1|b3d1,b3d1
6k1/3p1p2/3B1p1p/bpP5/pP1n3P/P4R2/3pr3/7K b - - 0 48|2|d2d1q,d2d1r|f3f1,f3f1
r3k2r/pppb1ppp/8/2P3q1/3n4/1R2Nn1P/P4KB1/8 b kq - 1 26|2|g5h4|f2f1
R7/Q2P4/5pk1/2B1pN1p/6pP/8/4B2K/5R2 w - - 6 55|2|a8g8|g6h7
r3k3/1b2bpQp/4pn2/pNq5/2p4P/P2p4/1P4P1/2RBKR2 b q - 1 25|2|c5e3|d1e2
6k1/8/1P4P1/p1p5/3n4/3rq3/PP4KP/4N3 b - - 9 50|2|d3d2|g2f1
5Q2/1k1B4/8/pp5p/P2pRB2/3P4/1P5K/R7 w - - 1 50|2|f8b8,e4e6|b7a6,b5b4
r2q1b1r/1ppbk1p1/2n1p1B1/3n4/p7/6B1/PPPQNP1P/R3K1R1 w Q - 3 17|2|d2g5|d5f6
7r/1b1p1pN1/5k1p/1Pq5/r4PB1/2nP4/p5PP/1R2K2R b - - 1 30|2|a2b1q,a2b1r|g4d1,g4d1
3r3k/3B1n1p/2p3p1/Qb3N2/P2P3b/7P/1P3PP1/R1B1R1K1 w - - 6 36|2|a5d8|f7d8
2k5/8/8/B2p3b/2p5/p1P5/4q3/6K1 b - - 21 64|2|a3a2,h5f3|a5b4,a5b4
6k1/6b1/2B5/1Pp2ppQ/P1P1p2P/7R/5P2/6K1 w - - 1 44|2|c6d5|g8f8
`

export const RUSH = RAW.trim()
  .split('\n')
  .map((l, i) => {
    const [fen, mate, first, rep] = l.split('|')
    const f = first.split(',')
    const r = rep ? rep.split(',') : []
    return { id: 'r' + i, fen, mate: +mate, first: f, replies: Object.fromEntries(f.map((x, k) => [x, r[k]]).filter(([, y]) => y)) }
  })

export const RUSH_REWARD = { coin: 'USDT', perSolve: 3 }

const shuffle = (a) => {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}
/** Опашка за една игра: първо няколко "мат в 1" за загрявка, после смесено (по-трудно) */
export function rushQueue() {
  const m1 = shuffle(RUSH.filter((p) => p.mate === 1))
  const m2 = shuffle(RUSH.filter((p) => p.mate === 2))
  const q = m1.splice(0, 4)
  while (m1.length || m2.length) {
    if (m1.length) q.push(m1.shift())
    if (m2.length) q.push(m2.shift())
    if (m2.length) q.push(m2.shift())
  }
  return q
}
