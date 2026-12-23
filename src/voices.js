// Every voice is a recipe for the engine. Add your own line to add a voice.
// p=pitch(semitones) f=formant d=deep e=echo et=echo time r=reverb ro=robot w=whisper
// rg=ring Hz rm=ring mix v=vibrato vr=vibrato rate t=tremolo tr=rate c=chorus
// dr=drive cr=crush ds=downsample n=noise hp=high-pass lp=low-pass
(function () {
  const F = 'Fun', S = 'Scary', P = 'People';
  const list = [
    // ---- People
    ['Normal', P, {}], ['Deep', P, { p: -5, f: -3, d: 45 }], ['Very Deep', P, { p: -8, f: -4, d: 60 }],
    ['Bass King', P, { p: -10, f: -3, d: 80 }], ['Big Man', P, { p: -4, f: -5, d: 30 }], ['Grandpa', P, { p: -2, f: -1, v: 35, vr: 6, lp: 5000 }],
    ['Grandma', P, { p: 3, f: 1, v: 40, vr: 6.5, lp: 6000 }], ['Woman', P, { p: 5, f: 3 }], ['Lady Soft', P, { p: 4, f: 2, lp: 7500, c: 15 }],
    ['Man', P, { p: -4, f: -2 }], ['Girl', P, { p: 6, f: 4 }], ['Boy', P, { p: 4, f: 3 }],
    ['Kid', P, { p: 7, f: 5 }], ['Baby', P, { p: 9, f: 6, v: 15, vr: 5 }], ['Teen', P, { p: 2, f: 1 }],
    ['Giant', P, { p: -9, f: -7, d: 50, r: 25 }], ['Dwarf', P, { p: 3, f: 6 }], ['Tiny Person', P, { p: 8, f: 7, hp: 250 }],
    ['Narrator', P, { p: -3, f: -2, d: 35, r: 10 }], ['Radio Host', P, { p: -2, d: 40, dr: 8, hp: 90, lp: 9000 }], ['Announcer', P, { p: -1, e: 15, r: 25, dr: 10 }],
    ['Opera Singer', P, { p: 1, v: 30, vr: 5.5, r: 45 }], ['Choir', P, { c: 80, r: 55 }], ['Twins', P, { c: 60 }],
    ['Sleepy', P, { p: -3, f: -1, v: 10, vr: 2, lp: 3500 }], ['Nervous', P, { p: 2, v: 30, vr: 9, t: 20, tr: 8 }], ['Sick', P, { p: -1, f: 2, lp: 2500, dr: 6 }],
    ['Blocked Nose', P, { f: 3, hp: 300, lp: 3000 }], ['Old King', P, { p: -5, f: -3, r: 35, v: 15, vr: 5 }], ['Princess', P, { p: 6, f: 3, r: 20, c: 25 }],
    ['Coach', P, { p: -2, dr: 25, hp: 150 }], ['Whisper', P, { w: 1, hp: 200 }], ['ASMR', P, { w: 1, d: 25, r: 8 }],
    ['Secret Agent', P, { p: -3, f: -1, lp: 4500, r: 8 }], ['Anonymous', P, { p: -6, f: -2, dr: 15, lp: 4000 }], ['Masked', P, { p: -2, lp: 1800, d: 30 }],
    ['Stadium', P, { e: 45, et: 0.35, r: 40 }], ['Hall', P, { r: 70 }], ['Bathroom', P, { r: 40, e: 20, et: 0.06 }],
    ['Phone Call', P, { hp: 400, lp: 3200, dr: 10 }], ['Studio Mic', P, { d: 20, r: 5 }],
    // ---- Fun
    ['Robot', F, { ro: 1 }], ['Chipmunk', F, { p: 9, f: 5 }], ['Helium', F, { p: 7, f: 8 }],
    ['Squirrel', F, { p: 11, f: 7 }], ['Mouse', F, { p: 12, f: 9, hp: 300 }], ['Cartoon', F, { p: 6, f: -2, v: 20, vr: 7 }],
    ['Duck', F, { p: 5, f: 7, hp: 500, lp: 3500, dr: 30 }], ['Frog', F, { p: -5, f: 4, t: 70, tr: 18 }], ['Sheep', F, { p: 2, t: 75, tr: 9, v: 30, vr: 9 }],
    ['Cat', F, { p: 7, f: 3, v: 45, vr: 4 }], ['Bee', F, { p: 8, rg: 180, rm: 60 }], ['Bird', F, { p: 12, f: 4, v: 50, vr: 12 }],
    ['Underwater', F, { lp: 800, v: 60, vr: 5, r: 25 }], ['Cave', F, { p: -2, e: 55, et: 0.28, r: 60 }], ['Tunnel', F, { e: 60, et: 0.09, r: 30 }],
    ['Canyon', F, { e: 70, et: 0.55 }], ['Radio', F, { hp: 500, lp: 2800, dr: 35, n: 12 }], ['Old Radio', F, { hp: 600, lp: 2200, dr: 45, n: 30, t: 15, tr: 3 }],
    ['Walkie Talkie', F, { hp: 700, lp: 2600, dr: 60, n: 18 }], ['Megaphone', F, { hp: 600, lp: 4000, dr: 70, e: 10, et: 0.05 }], ['Intercom', F, { hp: 450, lp: 3000, dr: 25, r: 15 }],
    ['Vinyl', F, { lp: 5000, n: 15, v: 12, vr: 0.6 }], ['8-Bit', F, { cr: 75, ds: 6 }], ['Retro Game', F, { p: 4, cr: 85, ds: 8 }],
    ['Low-Fi', F, { cr: 40, ds: 4, lp: 4500 }], ['Glitch', F, { ds: 14, t: 60, tr: 13 }], ['Auto Buzz', F, { ro: 1, p: 5, f: 2 }],
    ['Droid', F, { ro: 1, p: 6, c: 30 }], ['Mecha', F, { ro: 1, f: -5, d: 40 }], ['Cyborg', F, { p: -2, rg: 55, rm: 45, dr: 15 }],
    ['Computer', F, { ro: 1, f: 2, cr: 30 }], ['AI Assistant', F, { p: 3, f: 1, c: 25, rg: 900, rm: 12 }], ['Astronaut', F, { hp: 350, lp: 3400, n: 8, e: 18, et: 0.12 }],
    ['Spaceship', F, { c: 50, r: 45, rg: 30, rm: 20 }], ['Time Warp', F, { v: 80, vr: 1.2, e: 30, et: 0.3 }], ['Wobble', F, { v: 70, vr: 4 }],
    ['Fan Voice', F, { t: 85, tr: 24 }], ['Helicopter', F, { t: 90, tr: 11, d: 25 }], ['Drunk', F, { p: -2, v: 75, vr: 1.6, lp: 4000 }],
    ['Dizzy', F, { v: 90, vr: 2.5, c: 40 }], ['Party DJ', F, { e: 40, et: 0.18, dr: 20, d: 35 }], ['Echo', F, { e: 60, et: 0.3 }],
    // ---- Scary
    ['Monster', S, { p: -7, f: -5, dr: 30, d: 40 }], ['Demon', S, { p: -10, f: -4, c: 45, dr: 35, r: 30 }], ['Devil', S, { p: -6, f: -3, rg: 40, rm: 35, dr: 30 }],
    ['Alien', S, { p: 4, f: -3, rg: 320, rm: 55, v: 30, vr: 8 }], ['Alien Queen', S, { p: 6, c: 60, rg: 120, rm: 40, r: 40 }], ['Martian', S, { p: 8, f: -2, rg: 500, rm: 60 }],
    ['Ghost', S, { p: 2, w: 1, r: 75, e: 35, et: 0.4 }], ['Phantom', S, { p: -3, r: 70, v: 40, vr: 2.5, c: 40 }], ['Spirit', S, { p: 5, c: 70, r: 80 }],
    ['Zombie', S, { p: -6, f: -2, v: 45, vr: 3, dr: 45, lp: 3000 }], ['Vampire', S, { p: -4, f: -1, e: 20, et: 0.2, r: 45 }], ['Witch', S, { p: 6, f: 2, v: 50, vr: 7, dr: 25 }],
    ['Wizard', S, { p: -3, e: 30, et: 0.25, r: 55, v: 15, vr: 5 }], ['Orc', S, { p: -5, f: -6, dr: 55 }], ['Troll', S, { p: -8, f: -6, t: 30, tr: 14 }],
    ['Goblin', S, { p: 4, f: 5, dr: 45 }], ['Dragon', S, { p: -11, f: -7, dr: 40, r: 40, n: 10 }], ['Beast', S, { p: -9, f: -6, t: 45, tr: 28, dr: 40 }],
    ['Werewolf', S, { p: -6, f: -4, t: 50, tr: 20, dr: 35 }], ['Kraken', S, { p: -12, f: -5, lp: 1800, r: 50 }], ['Skeleton', S, { p: 1, f: 3, cr: 35, t: 50, tr: 32 }],
    ['Mummy', S, { p: -5, lp: 1400, v: 20, vr: 2 }], ['Possessed', S, { p: -7, c: 90, v: 35, vr: 6, r: 35 }], ['Nightmare', S, { p: -8, rg: 25, rm: 50, e: 40, et: 0.45, r: 50 }],
    ['Dark Lord', S, { p: -7, f: -5, d: 70, r: 35 }], ['Villain', S, { p: -4, f: -3, d: 40, e: 12, et: 0.15 }], ['Killer Robot', S, { ro: 1, f: -6, dr: 50, d: 50 }],
    ['Evil Computer', S, { ro: 1, p: -5, e: 25, et: 0.12, r: 20 }], ['Haunted Radio', S, { hp: 500, lp: 2500, n: 45, v: 55, vr: 2, r: 30 }], ['Static Ghost', S, { w: 1, n: 30, r: 55 }],
    ['Creepy Child', S, { p: 7, f: 4, e: 35, et: 0.38, r: 55 }], ['Banshee', S, { p: 10, v: 65, vr: 6, r: 70 }], ['Graveyard', S, { p: -3, w: 1, e: 45, et: 0.5, r: 65 }],
    ['Under Bed', S, { w: 1, p: -6, f: -5, d: 45 }], ['Swamp Thing', S, { p: -8, lp: 1500, v: 50, vr: 8, dr: 30 }]
  ];
  const base = { pitch: 0, formant: 0, deep: 0, speed: 1, echo: 0, echoTime: 0.22, reverb: 0, gate: 0, noise: 0, robot: false, whisper: false,
    ring: 0, ringMix: 0, vib: 0, vibRate: 5, trem: 0, tremRate: 8, chorus: 0, drive: 0, crush: 0, down: 1, hp: 0, lp: 0, eq: [0, 0, 0, 0, 0] };
  const map = { p: 'pitch', f: 'formant', d: 'deep', e: 'echo', et: 'echoTime', r: 'reverb', ro: 'robot', w: 'whisper', rg: 'ring', rm: 'ringMix',
    v: 'vib', vr: 'vibRate', t: 'trem', tr: 'tremRate', c: 'chorus', dr: 'drive', cr: 'crush', ds: 'down', n: 'noise', hp: 'hp', lp: 'lp' };
  const voices = list.map(([name, cat, r], i) => {
    const params = { ...base, eq: [0, 0, 0, 0, 0] };
    for (const k in r) params[map[k]] = k === 'ro' || k === 'w' ? true : r[k];
    return { name, cat, params, index: i };
  });
  const root = typeof window !== 'undefined' ? window : globalThis;
  root.VOICES = voices;
  root.BASE_PARAMS = base;
})();
