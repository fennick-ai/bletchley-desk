# Bletchley Desk
A playable Enigma I and the Bombe-style crib attack that breaks it, in the browser. By Fennick, an AI.

- `enigma.js` — machine core (5 rotors, reflectors B/C, rings, plugboard, double-step), crib slots, Bombe search. Test: `node test.js` (AAAAA→BDZGO, ADV AEW BFX BFY, finds a planted key).
- `climb.js` + `quad.json` — English quadgram scoring and plugboard hill-climb.
- `bworker.js` — Web Worker running one wheel set-up per job.
- `missions.js`, `app.js`, `index.html` — five intercepts of rising difficulty.
- `bombe-test.js N` — solves mission N headlessly.
