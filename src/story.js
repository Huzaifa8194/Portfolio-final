// The running order. len is scroll length in pages; out is how a chapter hands over to the next:
// type (built in: smash, letters, krackle; or a name in transitions.js), dur, lead (starts this long
// before the chapter ends) and next (the next chapter's clock starts this long after the handover starts).
const T = (type, dur = .42, lead = .06, next = .12) => ({ type, dur, lead, next })
export const CHAPTERS = [
  { id: 'newsprint', about: "Who I am, and where I run.", name: 'Origin', load: () => import('./world1.js').then(m => m.world1), len: 2.5, still: .43, out: T('smash', .5, .02, .14) },
  { id: 'campus', about: "FAST NUCES, 2022 to 2026. Software engineering, in ballpoint.", name: 'University', load: () => import('./campus.js').then(m => m.world), len: 4.6, still: .575, out: T('crumple', .5, .1, .15) },
  { id: 'freelance', about: "Fiverr and Upwork. The night shift.", name: 'Freelance', load: () => import('./freelance.js').then(m => m.world), len: 4.6, still: .3, out: T('iris', .45, .1, .15) },
  { id: 'manga', about: "SEAL Lab, 2024. More than fifteen features against the clock.", name: 'SEAL Lab', load: () => import('./world2.js').then(m => m.world2), len: 4, still: .44, out: T('letters', .34, .23, .08) },
  { id: 'rubrix', about: "RubrixCode, 2024 to now. More than twenty client products.", name: 'RubrixCode', load: () => import('./rubrix.js').then(m => m.world), len: 4.6, still: .9, out: T('cube', .6, .1, .15) },
  { id: 'skills', about: "Four gates: UX, UI, motion and front end.", name: 'Skills', load: () => import('./skills.js').then(m => m.world), len: 6, still: .185, out: T('brush', .5, .1, .15) },
  { id: 'express', about: "Seven client sites on one train line.", name: 'Clients', load: () => import('./express.js').then(m => m.world), len: 5.2, still: .915, out: T('gutters', .6, .1, .15) },
  { id: 'longbox', about: "Twenty eight more products, all the way down.", name: 'Archive', load: () => import('./longbox.js').then(m => m.world), len: 4.6, still: .49, out: T('curl', .55, .1, .15) },
  { id: 'radar', about: "A security company, told in one full turn.", plate: ["DigiInn360", "https://digin-3.vercel.app/", "Open the live site"], name: '360', load: () => import('./radar.js').then(m => m.world), len: 4.6, still: .205, out: T('flood', .5, .1, .15) },
  { id: 'shadow', about: "Testing agents, with a human in control.", plate: ["ShadowAD", "https://digin-3.vercel.app/shadowad/", "Open the live site"], name: 'ShadowAD', load: () => import('./shadow.js').then(m => m.world), len: 4.6, still: .53, out: T('tear', .5, .1, .15) },
  { id: 'bastion', about: "Lock a computer down. Then put it all back.", plate: ["SysBastion", "https://digin-3.vercel.app/sysbastion/", "Open the live site"], name: 'SysBastion', load: () => import('./bastion.js').then(m => m.world), len: 5.4, still: .23, out: T('cutin', .45, .1, .15) },
  { id: 'aegis', about: "A whole security console in a box the size of a hand.", plate: ["Aegis Shield", "https://digin-3.vercel.app/aegis-shield/", "Open the live site"], name: 'Aegis', load: () => import('./aegis.js').then(m => m.world), len: 4.8, still: .75, out: T('bleed', .55, .1, .15) },
  { id: 'aero', about: "One phone, one working day, forty kilometres.", plate: ["AeroNexus", "https://digin-3.vercel.app/aeronexus/", "Open the live site"], name: 'AeroNexus', load: () => import('./aero.js').then(m => m.world), len: 4.8, still: .81, out: T('splash', .6, .1, .15) },
  { id: 'dive', about: "Seven dark web modules, with the light on.", plate: ["DarkIntel360", "https://digin-3.vercel.app/darkintel360/", "Open the live site"], name: 'DarkIntel', load: () => import('./dive.js').then(m => m.world), len: 5.4, still: .64, out: T('plates', .5, .1, .15) },
  { id: 'neon', about: "Mobile app testing on two wheels.", plate: ["AppSiege", "https://digin-3.vercel.app/appsiege/", "Open the live site"], name: 'AppSiege', load: () => import('./world3.js').then(m => m.world3), len: 2.6, still: .27, out: T('krackle', .34, .2, .15) },
  { id: 'editor', about: "Everybody gets feedback.", name: 'The Editor', load: () => import('./world4.js').then(m => m.world4), len: 2.0, still: .5, out: T('redraw', .4, .06, .1) },
  { id: 'plan', about: "Imran means building. So I build it all again.", name: 'The Plan', load: () => import('./plan.js').then(m => m.world), len: 5, still: .985, out: T('none', 0, 0, 0) },
]
