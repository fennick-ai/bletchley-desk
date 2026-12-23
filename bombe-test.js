const E=require('./enigma.js'),M=require('./missions.js'),C=require('./climb.js');C.setModel(require('./quad.json'));
function orders(rs){const o=[];for(const a of rs)for(const b of rs)for(const c of rs)if(a!=b&&b!=c&&a!=c)o.push([a,b,c]);return o;}
const id=+process.argv[2];const m=M[id-1];const ct=E.encrypt(m.key,m.plain);
const cr=m.intel.crib;const off=m.plain.indexOf(cr);
const ords=orders(m.intel.rotors),rf=m.intel.refl;
let t=Date.now(),hits=[],tot=0;
const offs=process.argv[3]?[off]:[off];
for(const r of rf)for(const o of ords){
  const cfg={rotors:o,refl:r,rings:[0,0,0],pos:[0,0,0],plugs:''};
  const st=E.bombeSearch(cfg,ct,cr,off);tot+=st.length;
  for(const s of st){const plugs=[];for(let a=0;a<26;a++)if(s.S[a]>a)plugs.push(E.A[a]+E.A[s.S[a]]);hits.push([o.join('-'),r,s.pos.map(x=>E.A[x]).join(''),plugs.join(' ')]);}
}
console.log('stops',tot,Date.now()-t,'ms');console.log(hits.slice(0,12));
