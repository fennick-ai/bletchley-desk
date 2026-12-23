importScripts('enigma.js');
onmessage = function (ev) {
  const m = ev.data;
  const r = EnigmaCore.bombeSearch(m.cfg, m.cipher, m.crib, m.offset, { maxHyp: m.maxHyp || 4 });
  postMessage({ id: m.id, cfg: m.cfg, offset: m.offset, stops: r });
};
