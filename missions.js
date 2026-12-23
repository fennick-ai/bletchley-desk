// Mission data. Plaintext uses X as the word separator, as real operators did.
const MISSIONS = [
  { id: 1, title: 'First message', blurb: 'Learn the machine. The key is given in full; decrypt the signal.',
    key: { rotors: ['I','II','III'], refl: 'B', rings: [0,0,0], pos: [12,0,19], plugs: 'AT BL DF' },
    plain: 'GOODXMORNINGXTHISXISXTHEXSIGNALXSTATIONXTESTINGXTHEXMACHINEXIFXYOUXCANXREADXTHISXYOUXHAVEXDECIPHEREDXYOURXFIRSTXMESSAGE',
    intel: { known: 'full', rotorsKnown: true },
    brief: 'Intercepted from a training station. The operator’s settings sheet fell into your hands: wheel order I‑II‑III, reflector B, ring settings AAA, starting positions MAT, plugboard AT BL DF. Set the machine to match, then press <b>Decrypt intercept</b>. (Spaces in these messages were typed as X.)' },
  { id: 2, title: 'Weather report', blurb: 'Wheels known, no plugboard, start position unknown. The crib is the message opening.',
    key: { rotors: ['I','II','III'], refl: 'B', rings: [0,0,0], pos: [3,17,9], plugs: '' },
    plain: 'WEATHERXREPORTXWINDXNORTHWESTXFORCEXSIXXSEAXROUGHXVISIBILITYXTWOXMILESXBAROMETERXFALLINGXSTORMXAPPROACHINGXFROMXTHEXWESTXBYXNIGHTFALLXALLXVESSELSXTOXSEEKXSHELTERXINXHARBOUR',
    intel: { rotors: ['I','II','III'], refl: ['B'], crib: 'WEATHERXREPORT', offset: [0,0], plugs: 0 },
    brief: 'A coastal weather station, a very routine operator. Wheels I‑II‑III, reflector B, rings AAA, <b>no plugboard</b>. Only the start positions are unknown. Weather messages always open <b>WEATHERXREPORT</b>. Hand that crib to the Bombe, then read what comes out.' },
  { id: 3, title: 'Which wheels?', blurb: 'Three wheels out of five, in any order. Three cables. Crib at the very end.',
    key: { rotors: ['V','I','III'], refl: 'B', rings: [0,0,0], pos: [21,4,13], plugs: 'AT BL DF' },
    plain: 'FIRSTXPATROLXRETURNEDXTOXPORTXATXSIXXTHEXSECONDXPATROLXISXSTILLXATXSEAXFUELXSTATUSXGOODXCREWXMORALEXHIGHXNOTHINGXTOXREPORT',
    intel: { rotors: ['I','II','III','IV','V'], refl: ['B'], crib: 'NOTHINGXTOXREPORT', offset: 'end', plugs: 3 },
    brief: 'Same net, but now a plugboard with three cables, and the wheel order changed overnight. Any three of the five wheels, any order (60 possibilities). This operator signs off every message with <b>NOTHINGXTOXREPORT</b> as the last letters. Let the Bombe try all the orders. Stops will give you some cables; finish the plugboard by reading the text.' },
  { id: 4, title: 'Somewhere in the message', blurb: 'Five cables. You know the crib, not where it sits.',
    key: { rotors: ['V','II','IV'], refl: 'B', rings: [0,0,0], pos: [8,2,19], plugs: 'AT BL DF GJ HM' },
    plain: 'CONVOYXOFXFOURTEENXMERCHANTXSHIPSXSIGHTEDXATXDAWNXSOUTHXOFXICELANDXCOURSEXTWOXSEVENXZEROXSPEEDXNINEXKNOTSXESCORTEDXBYXTWOXDESTROYERSXANDXONEXCORVETTEXREQUESTXAIRXRECONNAISSANCEXATXFIRSTXLIGHTXANDXREPORTXWEATHERXONXARRIVAL',
    intel: { rotors: ['II','IV','V'], refl: ['B'], crib: 'REQUESTXAIRXRECONNAISSANCE', offset: [130,180], plugs: 5 },
    brief: 'A convoy report from the North Atlantic. Wheels are II, IV and V in some order (6 of them). Five cables. The air‑support request <b>REQUESTXAIRXRECONNAISSANCE</b> is in there, somewhere between letter 130 and letter 180. Use the crib drag to see which slots are even possible (no letter may encrypt to itself), then sweep them with the Bombe.' },
  { id: 5, title: 'Reflector C, eight cables', blurb: 'The full problem: wheels, reflector, plugboard, and the crib could be in either place.',
    key: { rotors: ['IV','V','I'], refl: 'C', rings: [0,0,0], pos: [14,23,6], plugs: 'AT BL DF GJ HM NW CE IQ' },
    plain: 'SUBMARINEXCONTACTXCONFIRMEDXBEARINGXTWOXTHREEXFIVEXRANGEXEIGHTXMILESXTHEXESCORTXGROUPXHASXBEENXORDEREDXTOXALTERXCOURSEXTOXTHEXNORTHXANDXPROCEEDXATXBESTXSPEEDXHEADQUARTERSXWILLXCONFIRMXTHEXRENDEZVOUSXPOSITIONXBYXRADIOXATXMIDNIGHTXREPEATXRENDEZVOUSXPOSITIONXWILLXFOLLOW',
    intel: { rotors: ['I','II','III','IV','V'], refl: ['B','C'], crib: 'RENDEZVOUSXPOSITIONXWILLXFOLLOW', offset: 'end', plugs: 8 },
    brief: 'The hardest net: the Kriegsmarine‑style one. Any three of five wheels in any order, reflector B <i>or</i> C, eight cables. Intelligence says the message ends <b>RENDEZVOUSXPOSITIONXWILLXFOLLOW</b>, a long crib in a known place. That is still 120 wheel set‑ups × 17,576 start positions, the kind of job the real Bombes were built for. Choose your wheels, run it, and expect false stops: read them.' }
];
if (typeof module !== 'undefined') module.exports = MISSIONS;
