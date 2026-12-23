// Language scoring + plugboard hill-climb. UMD.
(function (root) {
  const E = typeof require !== 'undefined' ? require('./enigma.js') : root.EnigmaCore;
  let Q = null, FLOOR = -8;
  function setModel(m) { Q = m.q; FLOOR = m.f; }
  function score(t) {
    t = t.replace(/X/g, '');
    let s = 0;
    for (let i = 0; i + 4 <= t.length; i++) { const v = Q[t.substr(i, 4)]; s += v === undefined ? FLOOR : v; }
    return s / Math.max(1, t.length - 3);
  }
  function decryptWith(cfg, plugs, cipher) { return E.encrypt(Object.assign({}, cfg, { plugs }), cipher); }
  function plugList(plugs) { return plugs.split(/\s+/).filter(Boolean); }
  // Hill-climb plugboard: start from fixed plugs, try adding/removing/swapping pairs.
  function refine(cfg, startPlugs, cipher, locked, maxIter) {
    locked = new Set((locked || '').split('')); // letters whose partners are certain
    let plugs = plugList(startPlugs);
    let best = score(decryptWith(cfg, plugs.join(' '), cipher));
    const A = E.A;
    for (let it = 0; it < (maxIter || 6); it++) {
      let improved = false, cand = null;
      const used = {}; for (const p of plugs) { used[p[0]] = p[1]; used[p[1]] = p[0]; }
      for (let i = 0; i < 26; i++) for (let j = i + 1; j < 26; j++) {
        const a = A[i], b = A[j];
        if (locked.has(a) || locked.has(b)) continue;
        if (used[a] === b) continue;
        // add pair a-b, dropping partners of a and b
        let np = plugs.filter(p => !p.includes(a) && !p.includes(b));
        // dropping a locked partner is not allowed
        if (plugs.some(p => (p.includes(a) || p.includes(b)) && (locked.has(p[0]) || locked.has(p[1])))) continue;
        np.push(a + b);
        const s = score(decryptWith(cfg, np.join(' '), cipher));
        if (s > best + 1e-9) { best = s; cand = np; improved = true; }
      }
      if (!improved) break;
      plugs = cand;
    }
    return { plugs: plugs.join(' '), score: best };
  }
  const api = { setModel, score, refine, decryptWith };
  if (typeof module !== 'undefined') module.exports = api; else root.EnigmaClimb = api;
})(typeof self !== 'undefined' ? self : this);
