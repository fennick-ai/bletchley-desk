// Enigma I (Wehrmacht) core + crib/bombe-style analysis. UMD, node-testable.
(function (root) {
  const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const ROTORS = {
    I:   { w: 'EKMFLGDQVZNTOWYHXUSPAIBRCJ', n: 'Q' },
    II:  { w: 'AJDKSIRUXBLHWTMCQGZNPYFVOE', n: 'E' },
    III: { w: 'BDFHJLCPRTXVZNYEIWGAKMUSQO', n: 'V' },
    IV:  { w: 'ESOVPZJAYQUIRHXLNFTGKDCMWB', n: 'J' },
    V:   { w: 'VZBRGITYUPSDNHLXAWMJQOFECK', n: 'Z' }
  };
  const REFLECTORS = { B: 'YRUHQSLDPXNGOKMIEBFZCWVJAT', C: 'FVPJIAOYEDRZXWGCTKUQSBNMHL' };
  const ci = c => c.charCodeAt(0) - 65;
  function inv(arr) { const r = new Array(26); for (let i = 0; i < 26; i++) r[arr[i]] = i; return r; }
  function wire(s) { return Array.from(s, ci); }
  const IDENT = Array.from({ length: 26 }, (_, i) => i);

  function plugMap(plugs) {
    const m = IDENT.slice();
    for (const p of (plugs || '').split(/[\s,]+/).filter(Boolean)) {
      const a = ci(p[0]), b = ci(p[1]); m[a] = b; m[b] = a;
    }
    return m;
  }
  function validPlugs(plugs) {
    const seen = new Set(); const ps = (plugs || '').split(/[\s,]+/).filter(Boolean);
    if (ps.length > 13) return false;
    for (const p of ps) {
      if (!/^[A-Z]{2}$/.test(p) || p[0] === p[1] || seen.has(p[0]) || seen.has(p[1])) return false;
      seen.add(p[0]); seen.add(p[1]);
    }
    return true;
  }
  class Enigma {
    constructor(cfg) {
      this.cfg = cfg;
      this.fw = cfg.rotors.map(r => wire(ROTORS[r].w));
      this.bw = this.fw.map(inv);
      this.notch = cfg.rotors.map(r => ci(ROTORS[r].n));
      this.refl = wire(REFLECTORS[cfg.refl || 'B']);
      this.ring = cfg.rings.slice();
      this.pos = cfg.pos.slice();
      this.plug = plugMap(cfg.plugs);
    }
    step() {
      const p = this.pos, n = this.notch;
      const mid = p[1] === n[1];
      const right = p[2] === n[2];
      if (mid) { p[0] = (p[0] + 1) % 26; p[1] = (p[1] + 1) % 26; }
      else if (right) p[1] = (p[1] + 1) % 26;
      p[2] = (p[2] + 1) % 26;
    }
    // contact indices along the path (for animation)
    through(x) {
      const trace = [x];
      x = this.plug[x]; trace.push(x);
      for (let i = 2; i >= 0; i--) {
        const sh = (this.pos[i] - this.ring[i] + 26) % 26;
        x = (this.fw[i][(x + sh) % 26] - sh + 26) % 26; trace.push(x);
      }
      x = this.refl[x]; trace.push(x);
      for (let i = 0; i < 3; i++) {
        const sh = (this.pos[i] - this.ring[i] + 26) % 26;
        x = (this.bw[i][(x + sh) % 26] - sh + 26) % 26; trace.push(x);
      }
      x = this.plug[x]; trace.push(x);
      return trace;
    }
    press(x) { this.step(); const t = this.through(x); return { out: t[t.length - 1], trace: t }; }
    encode(text) {
      let o = '';
      for (const ch of text.toUpperCase()) { if (ch < 'A' || ch > 'Z') continue; o += A[this.press(ci(ch)).out]; }
      return o;
    }
  }
  function encrypt(cfg, text) { return new Enigma(cfg).encode(text); }

  function advance(e, pos, k) {
    const save = e.pos; e.pos = pos.slice();
    for (let i = 0; i < k; i++) e.step();
    const r = e.pos; e.pos = save; return r;
  }
  function cribSlots(cipher, crib) {
    const r = [];
    for (let o = 0; o + crib.length <= cipher.length; o++) {
      let ok = true;
      for (let i = 0; i < crib.length; i++) if (cipher[o + i] === crib[i]) { ok = false; break; }
      if (ok) r.push(o);
    }
    return r;
  }
  // Propagate plugboard hypothesis S(hyp)=val through crib equations S(c)=P(S(p)).
  function bombeTest(perms, plain, cipher, hyp, val) {
    const S = new Int8Array(26).fill(-1);
    function set(a, b) {
      if (S[a] === b) return true;
      if (S[a] !== -1 || S[b] !== -1) return false;
      S[a] = b; S[b] = a; return true;
    }
    if (!set(hyp, val)) return null;
    const n = plain.length;
    let changed = true;
    while (changed) {
      changed = false;
      for (let i = 0; i < n; i++) {
        const p = plain[i], c = cipher[i], P = perms[i];
        for (let d = 0; d < 2; d++) {
          const a = d ? c : p, b = d ? p : c;
          if (S[a] !== -1) {
            const t = P[S[a]];
            if (S[b] === -1) { if (!set(b, t)) return null; changed = true; }
            else if (S[b] !== t) return null;
          }
        }
      }
    }
    return S;
  }
  function menuLetter(plain, cipher) {
    const deg = new Array(26).fill(0);
    for (let i = 0; i < plain.length; i++) { deg[ci(plain[i])]++; deg[ci(cipher[i])]++; }
    let b = 0; for (let i = 1; i < 26; i++) if (deg[i] > deg[b]) b = i; return b;
  }
  // Search a range of start positions for a fixed rotor order/rings. crib sits at `offset`.
  function bombeSearch(cfg, cipher, crib, offset, opts) {
    opts = opts || {};
    const e = new Enigma(Object.assign({}, cfg, { plugs: '' }));
    const seg = cipher.substr(offset, crib.length);
    const plain = Array.from(crib, ci), cip = Array.from(seg, ci);
    const hyp = menuLetter(crib, seg);
    const out = [], L = crib.length;
    const from = opts.from || 0, to = opts.to == null ? 17576 : opts.to;
    const perms = new Array(L);
    for (let idx = from; idx < to; idx++) {
      const startPos = [Math.floor(idx / 676), Math.floor(idx / 26) % 26, idx % 26];
      e.pos = advance(e, startPos, offset);
      for (let i = 0; i < L; i++) {
        e.step();
        const perm = new Array(26);
        for (let x = 0; x < 26; x++) {
          // plugless scrambler: bypass plug
          const t = e.through(x); perm[x] = t[t.length - 1];
        }
        perms[i] = perm;
      }
      // number of consistent hypotheses
      const found = [];
      for (let v = 0; v < 26; v++) {
        const S = bombeTest(perms, plain, cip, hyp, v);
        if (S) found.push({ pos: startPos, hyp: [hyp, v], S: Array.from(S) });
      }
      if (found.length && found.length <= (opts.maxHyp || 4)) for (const f of found) out.push(f);
    }
    return out;
  }
  const api = { A, ROTORS, REFLECTORS, Enigma, encrypt, plugMap, validPlugs, advance, cribSlots, bombeTest, menuLetter, bombeSearch, ci };
  if (typeof module !== 'undefined') module.exports = api; else root.EnigmaCore = api;
})(typeof self !== 'undefined' ? self : this);
