// All site content lives here. Edit copy, swap media, reorder projects.
//
// Sources: Series A copy and media come from the 2026 UX portfolio (DigiInn360 product sites,
// captured from digin-3.vercel.app). Series B stills were captured from each live site on
// 2026-12-15; laptop renders come from the 2024 portfolio.
// Assumptions to check (also listed in the hand-off):
// - Series B years are shown as "2024/25" because the exact launch year per site is unknown.
// - Series B roles say "Design and front end" from the old portfolio; adjust per project.
// - site.url is a guess until a domain is chosen.

export type Media = { src: string; alt: string };
export type Film = { src: string; poster: string; label: string; length: string };

export type Project = {
  slug: string;
  series: 'A' | 'B';
  serial: string;
  title: [string, string?];
  name: string;
  kind: string;
  year: string;
  role: string;
  live?: string;
  cover: Media;
  hero: Media;
  heroVideo?: string;
  films: Film[];
  lede: string;
  challenge: string;
  solution: string[];
  facts: { value: string; label: string }[];
  chapters: { n: string; name: string; note: string }[];
  palette: { name: string; hex: string }[];
  type?: string;
  stack: string;
  study?: string;
  gallery: Media[];
};

const m = (slug: string, file: string) => `/media/${slug}/${file}`;

export const site = {
  name: 'Huzaifa Imran',
  full: 'Muhammad Huzaifa Imran',
  role: 'UI/UX designer and frontend engineer',
  url: 'https://huzaifaimran.com',
  description:
    'Huzaifa Imran is a UI/UX designer and frontend engineer in Islamabad who makes security software and SaaS products easy to read, through interface, story and motion.',
  place: 'Islamabad, Pakistan',
  coords: '33.68° N, 73.05° E',
  email: 'huzaifa8195@gmail.com',
  linkedin: 'https://www.linkedin.com/in/muhammad-huzaifa-imran-340991293/',
  github: 'https://github.com/Huzaifa8194',
};

export const projects: Project[] = [
  {
    slug: 'digiinn360',
    series: 'A',
    serial: 'A0001',
    title: ['DigiInn', '360'],
    name: 'DigiInn360',
    kind: 'Company website',
    year: '2026',
    role: 'Design, motion, front end',
    live: 'https://digin-3.vercel.app/',
    cover: { src: m('digiinn360', 'cover.webp'), alt: 'DigiInn360 home: "See risk from every angle" beside a red radar sphere' },
    hero: { src: m('digiinn360', 'st-00.webp'), alt: 'The DigiInn360 hero with the radar sweeping the headline' },
    heroVideo: m('digiinn360', 'hero.mp4'),
    films: [],
    lede: 'The website for a cybersecurity company in Islamabad. One scroll is one full 360 degree turn, built on the company name, and every chapter sits at a bearing on a live radar.',
    challenge:
      'DigiInn360 sells penetration testing, compliance, managed security, its own products and training. That is a wide catalogue to explain in the three seconds a visitor gives a homepage, and each part still needed a clear route to the inquiry form.',
    solution: [
      'I took the idea from the name. The page turns once, from 000 to 360 degrees, and each service group owns a bearing: See, Test, Protect, Watch, Build, Talk. A radar sweeps behind the copy, risks flare red under the beam and cool to blue once they are handled.',
      "The red to blue shift became the story of every page on the site. The pointer is a lens, a click on empty space sends a ping, and a strip on the page runs four checks on the visitor's own browser without sending anything anywhere.",
    ],
    facts: [
      { value: '360°', label: 'One scroll, one full turn' },
      { value: '6', label: 'Chapters, each at a bearing' },
      { value: '28', label: 'Services in one list' },
      { value: '6', label: 'Product sites linked from one catalogue' },
    ],
    chapters: [
      { n: '000°', name: 'See', note: 'The hero. A radar sweeps the headline and the pointer is a lens.' },
      { n: '072°', name: 'Test', note: 'Find and fix security gaps, with two product cards and a live browser self-check.' },
      { n: '144°', name: 'Protect', note: 'Endpoints. The radar starts to cool from red to blue.' },
      { n: '216°', name: 'Watch', note: 'Detect and respond, with Aegis Shield and DarkIntel360.' },
      { n: '288°', name: 'Build', note: 'Five services as one list, then training.' },
      { n: '360°', name: 'Talk', note: 'The turn completes on the inquiry form.' },
    ],
    palette: [
      { name: 'Night', hex: '#03070f' },
      { name: 'Surface', hex: '#0b1422' },
      { name: 'Ink', hex: '#eef3f9' },
      { name: 'Risk red', hex: '#ff3341' },
      { name: 'Cooled blue', hex: '#5aa2ff' },
    ],
    type: 'Manrope 800 for display, JetBrains Mono for bearings and data',
    stack: 'Vite, TypeScript, GSAP ScrollTrigger, Lenis, raw WebGL, three.js',
    gallery: [
      { src: m('digiinn360', 'st-01.webp'), alt: '072°, Test: the bearing is the heading' },
      { src: m('digiinn360', 'st-02.webp'), alt: 'Product cards and the live browser self-check' },
      { src: m('digiinn360', 'st-03.webp'), alt: '144°, Protect your endpoints' },
      { src: m('digiinn360', 'st-04.webp'), alt: '216°, Watch: the radar has cooled to blue' },
      { src: m('digiinn360', 'st-06.webp'), alt: '288°, Build: five services as one list' },
      { src: m('digiinn360', 'st-08.webp'), alt: '360°, Talk: the turn completes on the form' },
    ],
  },
  {
    slug: 'shadowad',
    series: 'A',
    serial: 'A0002',
    title: ['Shadow', 'AD'],
    name: 'ShadowAD',
    kind: 'Product experience',
    year: '2026',
    role: 'Design, 3D, front end',
    live: 'https://digin-3.vercel.app/shadowad/',
    cover: { src: m('shadowad', 'cover.webp'), alt: 'ShadowAD: numbered blocks settling into a dome on a grey ridge' },
    hero: { src: m('shadowad', 'st-00.webp'), alt: 'The ShadowAD hero: blocks hovering apart over a ridge' },
    heroVideo: m('shadowad', 'hero.mp4'),
    films: [{ src: m('shadowad', 'film-1.mp4'), poster: m('shadowad', 'film-1-3.webp'), label: 'Launch film', length: '0:39' }],
    lede: 'A fleet of autonomous security testing agents, run against a network you own, with a human operator in control. I turned a complex engagement into three steps: describe, watch, read the report.',
    challenge:
      'An offensive security tool has to be shown without teaching anyone how to attack. Nothing on the page describes techniques or tooling, so the controls and the responsible use rules had to carry as much weight as the capability.',
    solution: [
      'The product became a bastion on a ridge. Numbered blocks hover apart, scroll settles them into a sealed dome, and the camera dives through the door into the fleet: six modules you can open, each one booting a working replica of the app with numbered pins that explain what you are looking at.',
      'The page ends by asking the visitor to declare a scope. Pick an estate and a size and the particles rebuild into that estate, with the most sensitive tier lit amber. The call to action becomes an email that already carries the scope.',
    ],
    facts: [
      { value: '6', label: 'Fleet modules, each opens the app' },
      { value: '6', label: 'Working screens in the HTML replica' },
      { value: '3', label: 'Steps: describe, watch, read' },
      { value: '114fps', label: 'On integrated graphics after tuning' },
    ],
    chapters: [
      { n: '00', name: 'The hero', note: 'Numbered blocks hover apart over a ridge.' },
      { n: '01', name: 'Sealed', note: 'One step settles them into a dome: test, prove, leave.' },
      { n: '02', name: 'Control plane', note: 'Through the door, into the fleet.' },
      { n: '03', name: 'Open a module', note: 'The icon opens the app itself, with numbered pins.' },
      { n: '09', name: 'Six controls', note: 'Rings around the core, one rule pinned to each.' },
      { n: '10', name: 'Declare a scope', note: 'The finale is a form you can see.' },
    ],
    palette: [
      { name: 'Ground', hex: '#0e0f12' },
      { name: 'Panel', hex: '#141518' },
      { name: 'Amber', hex: '#f5a524' },
      { name: 'Ink', hex: '#f4f4f5' },
      { name: 'Muted', hex: '#9a9ca3' },
    ],
    type: 'Inter with JetBrains Mono',
    stack: 'three.js, GSAP, Lenis, custom post pass, Web Audio',
    study: 'Motion structure studied from igloo.inc. Assets, copy and code are original.',
    gallery: [
      { src: m('shadowad', 'st-01.webp'), alt: 'The dome, sealed' },
      { src: m('shadowad', 'st-03.webp'), alt: 'The control plane opened: a working copy of the app beside its brief' },
      { src: m('shadowad', 'st-04.webp'), alt: 'Fleet 02, the war room' },
      { src: m('shadowad', 'st-06.webp'), alt: 'Fleet 04, the simulated exploitation graph' },
      { src: m('shadowad', 'st-09.webp'), alt: 'Six controls as rings' },
      { src: m('shadowad', 'st-11.webp'), alt: 'The same scene rebuilt as an on-prem forest' },
    ],
  },
  {
    slug: 'sysbastion',
    series: 'A',
    serial: 'A0003',
    title: ['Sys', 'Bastion'],
    name: 'SysBastion',
    kind: 'Product experience',
    year: '2026',
    role: 'Design, motion, front end',
    live: 'https://digin-3.vercel.app/sysbastion/',
    cover: { src: m('sysbastion', 'cover.webp'), alt: 'SysBastion: "Deny by default" over a spiral of interface panels' },
    hero: { src: m('sysbastion', 'st-00.webp'), alt: 'The SysBastion hero, deny by default' },
    heroVideo: m('sysbastion', 'hero.mp4'),
    films: [{ src: m('sysbastion', 'film-1.mp4'), poster: m('sysbastion', 'film-1-3.webp'), label: 'V1.4 promo', length: '0:59' }],
    lede: 'A Windows hardening console that closes risky defaults and journals every change so it can be put back exactly. The page lets you pick controls, preview each change and read the journal before anything is applied.',
    challenge:
      'Hardening settings are invisible and dry. Every claim on the page had to match an engineering report line by line, and the promise that every change can be reversed had to be something a visitor could watch happen.',
    solution: [
      'The app window carries the story. A spiral of rule cards, each a real panel of the interface, collapses to one card that flips and docks into its own slot in a rebuilt SysBastion window. Scroll then plays Apply and Restore inside it, with the journal filling in Was, Now and Time.',
      'Each of the five ways in opens a small working console, and the evidence chapter drops test results into four columns as physical objects. A lot of the work was performance: the elements restyled per scroll frame went from several hundred to a few dozen.',
    ],
    facts: [
      { value: '25', label: 'CSS properties driven by one scroll value' },
      { value: '5', label: 'Working console demos' },
      { value: '16', label: 'Tools on the wheel' },
      { value: '0.5s', label: 'Desktop LCP, layout shift 0' },
    ],
    chapters: [
      { n: '00', name: 'The hero', note: 'Deny by default, over a spiral of real interface panels.' },
      { n: '02', name: 'One click', note: 'The window docks and every change keeps its old value.' },
      { n: '04', name: 'Ways in', note: 'Five ways in, and the control for each.' },
      { n: '05', name: 'Restore', note: 'Restore all puts it back exactly as it was.' },
      { n: '07', name: 'Evidence', note: 'Every rule is checked four ways, then the results fall.' },
      { n: '09', name: 'Get a demo', note: 'One field, one button.' },
    ],
    palette: [
      { name: 'Ground', hex: '#000000' },
      { name: 'Ink flood', hex: '#c9daf8' },
      { name: 'Ink text', hex: '#1d3461' },
      { name: 'Sheet', hex: '#f6f6f6' },
      { name: 'Forge gold', hex: '#c79650' },
    ],
    type: 'Playfair for display, Switzer for interface',
    stack: 'Lenis driven CSS custom properties, WebGL, three.js, matter-js',
    study: 'Motion system studied from grail-app.com. Assets, copy and code are original.',
    gallery: [
      { src: m('sysbastion', 'st-01.webp'), alt: 'The problem, set as a headline' },
      { src: m('sysbastion', 'st-03.webp'), alt: 'One click: the rebuilt window on a wash of ink blue' },
      { src: m('sysbastion', 'st-04.webp'), alt: 'Applied: toggles on, journal filling' },
      { src: m('sysbastion', 'st-07.webp'), alt: 'Restore: exactly as it was' },
      { src: m('sysbastion', 'st-09.webp'), alt: 'UAC, forged in gold' },
      { src: m('sysbastion', 'st-11.webp'), alt: 'Evidence, with results as physical objects' },
    ],
  },
  {
    slug: 'aegis-shield',
    series: 'A',
    serial: 'A0004',
    title: ['Aegis', 'Shield'],
    name: 'Aegis Shield',
    kind: 'Product experience',
    year: '2026',
    role: 'Design, 3D, front end',
    live: 'https://digin-3.vercel.app/aegis-shield/',
    cover: { src: m('aegis-shield', 'cover.webp'), alt: 'Aegis Shield: "A complete SIEM in a box that fits in one hand" over the Mi713 appliance' },
    hero: { src: m('aegis-shield', 'st-00.webp'), alt: 'The Aegis Shield lid, seen from above' },
    heroVideo: m('aegis-shield', 'hero.mp4'),
    films: [{ src: m('aegis-shield', 'film-1.mp4'), poster: m('aegis-shield', 'film-1-7.webp'), label: '200 days to under 2 minutes', length: '1:08' }],
    lede: 'A threat hunting SIEM that ships on an appliance the size of a hand. The page is an unboxing: the lid lifts, the shield rises, a cable finds a monitor and the console boots.',
    challenge:
      'A buyer had to believe that a complete SIEM fits in one hand, and then see eight dense dashboards without losing sight of the object they run on.',
    solution: [
      'Everything happens on one dark desk. The lid lifts off the Mi713 and labels pin to the processor, memory, storage and network ports. The shield rises from the chip on a column of light, a cable crawls from the HDMI port to a monitor that rises out of the desk, and the boot log scrolls.',
      'The eight modules then play on that monitor using real dashboard captures, each one panning to the piece of evidence that matters. One timeline scrubs a single state object, so the model, the labels and the copy always agree.',
    ],
    facts: [
      { value: '8', label: 'Modules toured on one monitor' },
      { value: '1', label: 'Timeline scrubs the whole scene' },
      { value: '5', label: 'Labels pinned to the open board' },
      { value: '1:1', label: 'Model scale, one unit per centimetre' },
    ],
    chapters: [
      { n: '00', name: 'The lid', note: 'Top down on the Mi713. Scroll opens the box.' },
      { n: '02', name: 'Open', note: 'Labels pin to cooling, memory, the processor and the ports.' },
      { n: '03', name: 'Shield', note: 'It rises from the chip on a column of light.' },
      { n: '05', name: 'Boot', note: 'The log scrolls on the monitor that rose from the desk.' },
      { n: '08', name: 'Hunt', note: 'The whole attack story on one screen.' },
      { n: '12', name: 'The problem', note: '14 days against minutes.' },
    ],
    palette: [
      { name: 'Ground', hex: '#050608' },
      { name: 'Ink', hex: '#e9eef3' },
      { name: 'Cyan', hex: '#35d0f0' },
      { name: 'Alarm', hex: '#ff4d3d' },
      { name: 'Amber', hex: '#f6b21b' },
    ],
    type: 'Archivo variable, width 62 to 125, with JetBrains Mono',
    stack: 'three.js, GSAP ScrollTrigger, Lenis, canvas textures',
    study: 'Scroll structure studied from memoryquest.nl. Assets, copy and code are original.',
    gallery: [
      { src: m('aegis-shield', 'st-04.webp'), alt: 'Open it: labels pinned to the board' },
      { src: m('aegis-shield', 'st-06.webp'), alt: 'The shield, risen from the chip' },
      { src: m('aegis-shield', 'st-09.webp'), alt: 'One cable to a screen' },
      { src: m('aegis-shield', 'st-12.webp'), alt: 'Where do we start? Eight modules as a menu' },
      { src: m('aegis-shield', 'st-19.webp'), alt: 'Respond' },
      { src: m('aegis-shield', 'st-26.webp'), alt: 'ATT&CK' },
    ],
  },
  {
    slug: 'aeronexus',
    series: 'A',
    serial: 'A0005',
    title: ['Aero', 'Nexus'],
    name: 'AeroNexus',
    kind: 'Product experience',
    year: '2026',
    role: 'Design, 3D, front end',
    live: 'https://digin-3.vercel.app/aeronexus/',
    cover: { src: m('aeronexus', 'cover.webp'), alt: 'AeroNexus: a phone on a green cutting mat, about to be enrolled' },
    hero: { src: m('aeronexus', 'st-00.webp'), alt: 'The AeroNexus staging desk' },
    heroVideo: m('aeronexus', 'hero.mp4'),
    films: [{ src: m('aeronexus', 'film-1.mp4'), poster: m('aeronexus', 'film-1-0.webp'), label: 'The handover', length: '1:05' }],
    lede: 'A device management panel for company phone fleets. Instead of a feature list, the page follows one phone through one working shift, from the staging desk to forty kilometres out.',
    challenge:
      'Device management reads as a list of toggles. Its value only shows once a phone has left the office, which is exactly the moment a product page cannot usually show.',
    solution: [
      'One 3D phone stays on stage for the whole page and the day happens to it: enrolled at 09:00, locked to a kiosk, carried past a geofence, lost, messaged, wiped. The voice borrows from a research paper, with figures, an abstract and a sample size of one.',
      'The phone screens are drawn in canvas with the same code as the promo film, so the site and the film never drift apart. Some panel screens are concepts for features still being built and the page says so.',
    ],
    facts: [
      { value: '1', label: 'Phone, followed for a whole shift' },
      { value: '12', label: 'Chapters in one working day' },
      { value: '4', label: 'Stagings: desk, float, macro, wire' },
      { value: '3', label: 'Policy profiles side by side' },
    ],
    chapters: [
      { n: '01', name: 'The hero', note: 'The staging desk: a phone on a cutting mat, about to be enrolled.' },
      { n: '05', name: 'Handed over', note: '09:00 at the office.' },
      { n: '06', name: 'One app only', note: '0.1 km out, kiosk mode pins it to one app.' },
      { n: '07', name: 'Crosses the fence', note: '9 km out, the panel flags it as it leaves.' },
      { n: '08', name: 'Left on a bus', note: '29 km out, Lost Mode locks it and rings it.' },
      { n: '09', name: 'Still in control', note: 'The audit printed as a receipt, 40 km out.' },
    ],
    palette: [
      { name: 'Ink', hex: '#071018' },
      { name: 'Panel', hex: '#0f1c26' },
      { name: 'Paper', hex: '#e6fff8' },
      { name: 'Teal', hex: '#14b8a6' },
      { name: 'Amber', hex: '#f2a65a' },
    ],
    type: 'Hanken Grotesk, Sora, Literata and DM Mono',
    stack: 'three.js, GSAP, Lenis, canvas',
    gallery: [
      { src: m('aeronexus', 'st-02.webp'), alt: 'It is not just a phone' },
      { src: m('aeronexus', 'st-06.webp'), alt: 'Powered by policy' },
      { src: m('aeronexus', 'st-13.webp'), alt: '0.1 km: one app only' },
      { src: m('aeronexus', 'st-15.webp'), alt: '9 km: crosses the fence' },
      { src: m('aeronexus', 'st-19.webp'), alt: 'We are still in control: the audit as a receipt' },
      { src: m('aeronexus', 'st-27.webp'), alt: 'Out of bounds, on the record' },
    ],
  },
  {
    slug: 'darkintel360',
    series: 'A',
    serial: 'A0006',
    title: ['DarkIntel', '360'],
    name: 'DarkIntel360',
    kind: 'Product experience',
    year: '2026',
    role: 'Design, illustration, front end',
    live: 'https://digin-3.vercel.app/darkintel360/',
    cover: { src: m('darkintel360', 'cover.webp'), alt: 'DarkIntel360: "Your data is being traded in the dark" under a lamp in a purple world' },
    hero: { src: m('darkintel360', 'st-00.webp'), alt: 'The DarkIntel360 hero, a probe under a lamp' },
    heroVideo: m('darkintel360', 'hero.mp4'),
    films: [{ src: m('darkintel360', 'film-1.mp4'), poster: m('darkintel360', 'film-1-0.webp'), label: 'Product ad, new interface', length: '0:43' }],
    lede: 'A dark web monitoring console with seven modules. The landing page is a mission briefing in bright illustrated worlds, with a cinematic loader and a working copy of the product inside each one.',
    challenge:
      'The subject is invisible and frightening, and the real data is sensitive. The usual answer is a black screen with green text, which tells a buyer nothing about what the product does for them.',
    solution: [
      'I went the other way: a probe flies in, and inside it is a console of seven windows. Each window opens onto its own illustrated world with its own palette, shared by the sky, the landscape and the product window. In every world the visitor finds three signals, then gets a debrief.',
      'The product windows are real DOM: sortable tables, drawers and tabs, with sensitive values masked. Credibility scores sit next to each claim so a rumour never looks like a confirmed sale.',
    ],
    facts: [
      { value: '7', label: 'Modules, each with its own world' },
      { value: '3', label: 'Signals to find in every module' },
      { value: '16', label: 'Screens redrawn in the new interface' },
      { value: '0', label: 'Free scroll: every move is a step' },
    ],
    chapters: [
      { n: '01', name: 'The hero', note: 'Your data is being traded in the dark. Turn on the light.' },
      { n: '04', name: 'Light on', note: 'As the product is named, the whole palette turns from night to day.' },
      { n: '05', name: 'The console', note: 'Inside the probe: seven windows on a curved wall.' },
      { n: '09', name: 'Dive in', note: 'Explore pushes the camera through the window into a working product screen.' },
      { n: '11', name: 'Signal one', note: 'A label opens the product at the feature it stands for.' },
      { n: '13', name: 'Debrief', note: 'All three found: what the module does, in three lines.' },
    ],
    palette: [
      { name: 'Ground', hex: '#6d2d93' },
      { name: 'Ink', hex: '#2a1145' },
      { name: 'Lime', hex: '#c6f36d' },
      { name: 'Lilac', hex: '#d9b8ff' },
      { name: 'Card', hex: '#fcf9ff' },
    ],
    type: 'Geist with Geist Mono',
    stack: 'three.js toon shading, GSAP SplitText, d3-geo',
    gallery: [
      { src: m('darkintel360', 'st-03.webp'), alt: 'The light comes on as the product is named' },
      { src: m('darkintel360', 'st-04.webp'), alt: 'The console: seven windows, live map first' },
      { src: m('darkintel360', 'st-06.webp'), alt: 'Data leaks, with its own desert sky' },
      { src: m('darkintel360', 'st-08.webp'), alt: 'Through the glass: the live map as a working product screen' },
      { src: m('darkintel360', 'st-10.webp'), alt: 'Signal found: the product opens on that feature, with a guided step' },
      { src: m('darkintel360', 'ui-09_cred.webp'), alt: 'Credentials, values masked' },
    ],
  },
  {
    slug: 'appsiege',
    series: 'A',
    serial: 'A0007',
    title: ['App', 'Siege'],
    name: 'AppSiege',
    kind: 'Product experience',
    year: '2026',
    role: 'Design, WebGL, front end',
    live: 'https://digin-3.vercel.app/appsiege/',
    cover: { src: m('appsiege', 'cover.webp'), alt: 'AppSiege: "Agentic mobile pentesting" refracted through a glass ring' },
    hero: { src: m('appsiege', 'st-00.webp'), alt: 'The AppSiege hero: a logo ring turning in a starfield' },
    heroVideo: m('appsiege', 'hero.mp4'),
    films: [{ src: m('appsiege', 'film-1.mp4'), poster: m('appsiege', 'film-1-2.webp'), label: 'Layer by layer', length: '0:45' }],
    lede: 'Mobile app penetration testing run by three agents. The page walks from uploading an APK or IPA, through static and dynamic testing and the moments a human has to approve, to the report with the exact fix.',
    challenge:
      'A pentest pipeline is abstract, and real screenshots carry personal looking data. The story needed a safe stand in and a shape that a product manager could follow without a security background.',
    solution: [
      'The test runs on a fictional food delivery app called HotBite. Eight glass cards ride a helix around a crystal spine, one per step: upload, static analysis, getting past protections, using the app like a person, asking first, every endpoint, caught in the act, the exact fix.',
      'There is no video at runtime. The eight scenes are drawn in code, baked to textures and replayed in the shader, and a readable document is prerendered at build time for crawlers and for anyone without WebGL.',
    ],
    facts: [
      { value: '8', label: 'Glass cards, one per step' },
      { value: '0', label: 'Videos at runtime, every scene is code' },
      { value: '1', label: 'WebGL canvas over a virtual scroll' },
      { value: '336', label: 'Reference frames studied' },
    ],
    chapters: [
      { n: '00', name: 'The hero', note: 'A logo ring on a ribbon, turning in a starfield.' },
      { n: '03', name: 'Upload the app', note: 'The first glass card on the helix.' },
      { n: '06', name: 'Asks you first', note: 'A human approves the risky step.' },
      { n: '08', name: 'Caught in the act', note: 'One cell turns red.' },
      { n: '09', name: 'The exact fix', note: 'The report card, with the remedy.' },
      { n: '11', name: 'The report', note: 'A hex mesh panel.' },
    ],
    palette: [
      { name: 'Ground', hex: '#070a0d' },
      { name: 'Ink', hex: '#eef2f5' },
      { name: 'Teal', hex: '#4fe3cf' },
      { name: 'Lavender', hex: '#b4a6ff' },
    ],
    type: 'Geist Mono at 300, 400 and 500',
    stack: 'three.js, GSAP, Lenis, baked scene textures',
    study: 'Structure studied from activetheory.net. Assets, copy and code are original.',
    gallery: [
      { src: m('appsiege', 'st-05.webp'), alt: 'The headline through the glass ring' },
      { src: m('appsiege', 'st-07.webp'), alt: 'Upload the app, then static analysis' },
      { src: m('appsiege', 'st-10.webp'), alt: 'Risky step? It asks you first' },
      { src: m('appsiege', 'st-12.webp'), alt: 'Caught in the act' },
      { src: m('appsiege', 'st-13.webp'), alt: 'The exact fix' },
      { src: m('appsiege', 'st-17.webp'), alt: 'The report' },
    ],
  },
  // Series B: client work, 2024 to 2025
  {
    slug: 'rivera',
    series: 'B',
    serial: 'B0001',
    title: ['Rivera', 'Travels'],
    name: 'Rivera Travels',
    kind: 'Travel booking platform',
    year: '2024/25',
    role: 'Design and front end',
    live: 'https://rivera-delta.vercel.app/',
    cover: { src: m('rivera', 'live-00.webp'), alt: 'Rivera home: "Discover Europe, your way" over an alpine valley, with flight search below' },
    hero: { src: m('rivera', 'live-00.webp'), alt: 'The Rivera home page' },
    films: [],
    lede: 'A travel site for European holidays. Flight and hotel search sits directly under the hero, so planning starts on the first screen instead of three clicks in.',
    challenge:
      'Travel sites tend to open with a mood photo and hide the search. Rivera had to inspire and convert at once, on a page that a visitor would come back to several times while planning a single trip.',
    solution: [
      'The page leads with one alpine image and one sentence, then puts the search box on the fold line so it is visible before the first scroll. Top picks, vacation types and the reasons to book follow as short, scannable rows.',
      'Destination cards share one format (photo, nights, price, a single action), which keeps the catalogue easy to compare as it grows.',
    ],
    facts: [],
    chapters: [],
    palette: [
      { name: 'Navy', hex: '#123b6d' },
      { name: 'Paper', hex: '#ffffff' },
      { name: 'Sky', hex: '#2f80ed' },
    ],
    stack: 'Next.js, React, Tailwind CSS',
    gallery: [
      { src: m('rivera', 'mock.webp'), alt: 'Rivera on a laptop' },
      { src: m('rivera', 'live-01.webp'), alt: 'Flight search on the fold line' },
      { src: m('rivera', 'live-02.webp'), alt: 'Top picks for 2025' },
      { src: m('rivera', 'live-03.webp'), alt: 'Plan your ideal vacation' },
    ],
  },
  {
    slug: 'mayvn',
    series: 'B',
    serial: 'B0002',
    title: ['Mayvn'],
    name: 'Mayvn',
    kind: 'AI marketing SaaS',
    year: '2024/25',
    role: 'Design and front end',
    live: 'https://mayvn.vercel.app/',
    cover: { src: m('mayvn', 'live-00.webp'), alt: 'Mayvn home: "Because great marketing should not feel like work" on a dark ground' },
    hero: { src: m('mayvn', 'live-00.webp'), alt: 'The Mayvn home page' },
    films: [],
    lede: 'An AI marketing assistant that generates, reviews and schedules campaign content through LLM pipelines, so a small team can run a brand without a content department.',
    challenge:
      'Every AI tool promises the same thing. Mayvn needed to show the actual workflow (generate, refine, schedule, analyse) rather than another chat box, and make automated content feel reviewable rather than risky.',
    solution: [
      'The landing page shows the output first: a wall of generated creatives the visitor can recognise as real social posts, then the four steps of the workflow as a single row.',
      'Inside the product, every generated piece passes a review state before it is scheduled, which made the automation feel controlled.',
    ],
    facts: [],
    chapters: [],
    palette: [
      { name: 'Night', hex: '#0b0f14' },
      { name: 'Teal', hex: '#2bb3c0' },
      { name: 'Ink', hex: '#f2f5f7' },
    ],
    stack: 'Next.js, Node.js, LLM pipelines',
    gallery: [
      { src: m('mayvn', 'mock.webp'), alt: 'Mayvn on a laptop' },
      { src: m('mayvn', 'live-02.webp'), alt: 'See AI in action: a wall of generated creatives' },
      { src: m('mayvn', 'live-03.webp'), alt: 'Unleash AI across your workflow' },
      { src: m('mayvn', 'live-04.webp'), alt: 'One plan, everything included' },
    ],
  },
  {
    slug: 'iwrity',
    series: 'B',
    serial: 'B0003',
    title: ['iWrity'],
    name: 'iWrity',
    kind: 'Author SaaS',
    year: '2024/25',
    role: 'Design and front end',
    live: 'https://www.iwrity.com/',
    cover: { src: m('iwrity', 'live-00.webp'), alt: 'iWrity home: "Honest reviews from real readers. Earned, never bought."' },
    hero: { src: m('iwrity', 'live-00.webp'), alt: 'The iWrity home page' },
    films: [],
    lede: 'A reader community for self-published authors. Authors earn points by reviewing other books in their genre and spend them to get honest reviews of their own, which stays inside Amazon policy.',
    challenge:
      'Paying for reviews breaks Amazon rules, and new books with no reviews stay invisible. The product had to explain an exchange system in one screen and make honesty the selling point, not a footnote.',
    solution: [
      'The hero says it plainly: earned, never bought. The page then walks through the loop (list your book, readers discover it, your ranking grows) and ends on plans with Stripe billing.',
      'Inside, reader and author matching runs on genre, and every review carries the reader so authors can trust what they get.',
    ],
    facts: [],
    chapters: [],
    palette: [
      { name: 'Paper', hex: '#ffffff' },
      { name: 'Ink', hex: '#0f1b2d' },
      { name: 'Signal', hex: '#ff6a00' },
    ],
    stack: 'Next.js, Node.js, Stripe',
    gallery: [
      { src: m('iwrity', 'mock.webp'), alt: 'iWrity on a laptop' },
      { src: m('iwrity', 'live-01.webp'), alt: 'Built for indie authors: the three step loop' },
      { src: m('iwrity', 'live-02.webp'), alt: 'Reviews from real readers' },
      { src: m('iwrity', 'live-04.webp'), alt: 'Choose your plan' },
    ],
  },
  {
    slug: 'bestcarevents',
    series: 'B',
    serial: 'B0004',
    title: ['BestCar', 'Events'],
    name: 'BestCarEvents',
    kind: 'Automotive platform',
    year: '2024/25',
    role: 'Design and front end',
    live: 'https://www.bestcarevents.com/',
    cover: { src: m('bestcarevents', 'live-00.webp'), alt: 'BestCarEvents home: a concours lawn under wide spaced capitals' },
    hero: { src: m('bestcarevents', 'live-00.webp'), alt: 'The BestCarEvents home page' },
    films: [],
    lede: 'A search platform for car events worldwide, with listings for cars, auctions, clubs and hotels. One structured interface over a lot of very different data.',
    challenge:
      'An event, a 1952 Jaguar for sale and a hotel for a rally weekend are different objects with different fields. Visitors still expected to browse them in one place and filter them the same way.',
    solution: [
      'Every listing type got its own card shape inside one shared grid and one set of filters. Events lead with dates, cars with specs and price, hotels with location.',
      'The tone borrows from concours culture: wide spaced capitals, lawn photography and a calm palette, so the listings feel curated rather than classified.',
    ],
    facts: [],
    chapters: [],
    palette: [
      { name: 'Cream', hex: '#f3eedd' },
      { name: 'Ink', hex: '#1a1a1a' },
      { name: 'Yellow', hex: '#f5c518' },
    ],
    stack: 'Next.js, React, REST APIs',
    gallery: [
      { src: m('bestcarevents', 'live-01.webp'), alt: 'Join our global car community' },
      { src: m('bestcarevents', 'live-02.webp'), alt: 'Featured cars with specs and price' },
      { src: m('bestcarevents', 'live-03.webp'), alt: 'Events with their dates and posters' },
      { src: m('bestcarevents', 'live-04.webp'), alt: 'Hotels for a rally weekend' },
    ],
  },
  {
    slug: 'lawandbar',
    series: 'B',
    serial: 'B0005',
    title: ['Law And', 'Bar'],
    name: 'Law And Bar Academy',
    kind: 'Legal education LMS',
    year: '2024/25',
    role: 'Design and front end',
    live: 'https://www.lawandbar.com/',
    cover: { src: m('lawandbar', 'live-00.webp'), alt: 'Law And Bar: "Learn law. Master practice." beside a gavel' },
    hero: { src: m('lawandbar', 'live-00.webp'), alt: 'The Law And Bar home page' },
    films: [],
    lede: 'An e-learning marketplace for legal professionals: courses with secure video hosting, law books, an SQE exam portal and subscriptions.',
    challenge:
      'Lawyers buy on trust. The platform had to look like an institution, deliver video securely and handle several payment routes without making the purchase feel complicated.',
    solution: [
      'A restrained serif, a deep green and plenty of white space set the tone. Courses, books and free resources share one card format with price and level up front.',
      'Video is delivered from AWS S3 with signed access, and Stripe handles subscriptions and one-off purchases from the same checkout.',
    ],
    facts: [],
    chapters: [],
    palette: [
      { name: 'Paper', hex: '#ffffff' },
      { name: 'Green', hex: '#0f5c46' },
      { name: 'Mint', hex: '#e7f6ef' },
    ],
    stack: 'Next.js, AWS S3, Stripe',
    gallery: [
      { src: m('lawandbar', 'live-01.webp'), alt: 'Courses with price and level up front' },
      { src: m('lawandbar', 'live-02.webp'), alt: 'Law books' },
      { src: m('lawandbar', 'live-03.webp'), alt: 'What our students say' },
      { src: m('lawandbar', 'app.webp'), alt: 'Law And Bar on a phone' },
    ],
  },
  {
    slug: 'oracle',
    series: 'B',
    serial: 'B0006',
    title: ['Oracle', 'Grupo'],
    name: 'Oracle Grupo',
    kind: 'Mining rental platform',
    year: '2024/25',
    role: 'Design and front end',
    live: 'https://oraclegroupo.vercel.app/',
    cover: { src: m('oracle', 'live-00.webp'), alt: 'Oracle Grupo home: "Our power. Your miner." over rows of mining rigs' },
    hero: { src: m('oracle', 'live-00.webp'), alt: 'The Oracle Grupo home page' },
    films: [],
    lede: 'A platform for renting crypto mining rigs, with a dashboard that reports output and efficiency in real time.',
    challenge:
      'Renting hardware you will never see is an act of trust. Newcomers needed to understand what they were paying for and see, live, that the machine was working for them.',
    solution: [
      'The public site leads with the physical facilities: racks, containers, the site itself. Live network numbers run across the top of every page.',
      'The dashboard reports hashrate, uptime and earnings per rig in real time, so the rental is visible from the first hour.',
    ],
    facts: [],
    chapters: [],
    palette: [
      { name: 'Coal', hex: '#121212' },
      { name: 'Gold', hex: '#f2b705' },
      { name: 'Paper', hex: '#ffffff' },
    ],
    stack: 'React, Node.js, real time dashboards',
    gallery: [
      { src: m('oracle', 'live-01.webp'), alt: 'What we provide for your mining needs' },
      { src: m('oracle', 'live-02.webp'), alt: 'Start your mining journey: the hardware' },
      { src: m('oracle', 'live-03.webp'), alt: 'Fifteen years in mining, on site' },
      { src: m('oracle', 'live-04.webp'), alt: 'Contact' },
    ],
  },
  {
    slug: 'sweden-relocators',
    series: 'B',
    serial: 'B0007',
    title: ['Sweden', 'Relocators'],
    name: 'Sweden Relocators',
    kind: 'Immigration platform',
    year: '2024/25',
    role: 'Design and front end',
    live: 'https://sr-web-latest.vercel.app/',
    cover: { src: m('nordic', 'live-00.webp'), alt: 'Sweden Relocators home: "Relocate to Sweden with an expert advise"' },
    hero: { src: m('nordic', 'live-00.webp'), alt: 'The Sweden Relocators home page' },
    films: [],
    lede: 'A multilingual immigration and relocation platform: client onboarding, document submission and permit status tracking for families moving to Sweden.',
    challenge:
      'Immigration law is long and stressful to read. Clients and case officers needed the same case to be clear from both sides, in several languages.',
    solution: [
      'Each route (family reunification, work permits, EU residence) became a page with the rules in plain order and one action at the end.',
      'Behind it, structured workflows move a case from onboarding to permit, with documents and messages attached to the case rather than lost in email.',
    ],
    facts: [],
    chapters: [],
    palette: [
      { name: 'Paper', hex: '#ffffff' },
      { name: 'Blue', hex: '#1d4ed8' },
      { name: 'Navy', hex: '#0b1f44' },
    ],
    stack: 'React, Laravel',
    gallery: [
      { src: m('nordic', 'live-01.webp'), alt: 'Family reunification, explained in order' },
      { src: m('nordic', 'live-02.webp'), alt: 'Departure and arrival services' },
      { src: m('nordic', 'live-03.webp'), alt: 'Experienced team, relocation services' },
      { src: m('nordic', 'live-04.webp'), alt: 'Solutions for host families' },
    ],
  },
];

/** img: the live site's first screen, captured from the site itself (December 2026). */
export type ArchiveItem = { name: string; kind: string; note: string; live?: string; img?: string };

export const archive: ArchiveItem[] = [
  { name: 'Law And Bar', kind: 'Legal education LMS', note: 'Sign up, course delivery and subscription screens.', live: 'https://www.lawandbar.com/', img: '/archive/law-and-bar.jpg' },
  { name: 'SQE Portal', kind: 'Exam preparation', note: 'The SQE portal for Law And Bar.', live: 'https://sqe-portal-lawandbar.vercel.app/', img: '/archive/sqe-portal.jpg' },
  { name: 'OnCue Logistics', kind: 'Marketing website', note: 'Designed and developed end to end.', live: 'https://oncuelogistics.com/', img: '/archive/oncue-logistics.jpg' },
  { name: 'iWrity', kind: 'Author SaaS', note: 'Author and reader matching, reviews, Stripe billing.', live: 'https://www.iwrity.com/', img: '/archive/iwrity.jpg' },
  { name: 'BestCarEvents', kind: 'Automotive platform', note: 'Event discovery, directory filters, marketplace listings.', live: 'https://www.bestcarevents.com/', img: '/archive/bestcarevents.jpg' },
  { name: 'Si3 & Si Her', kind: 'Web3 ecosystem', note: 'Community directory and DAO governance with IPFS and ENS.', live: 'https://www.si3.space/', img: '/archive/si3-and-si-her.jpg' },
  { name: 'TrueVin', kind: 'Vehicle lookup', note: 'Lookup screens on Lambda and DynamoDB, 1,000+ records.' },
  { name: 'Mayvn', kind: 'AI marketing SaaS', note: 'Generate, review and manage content through LLM pipelines.', live: 'https://mayvn.vercel.app/', img: '/archive/mayvn.jpg' },
  { name: 'Nordic Relocators', kind: 'Immigration platform', note: 'Multilingual pages and document submission flows.' },
  { name: 'TAD Token', kind: 'ERC-4626 vault', note: 'Wallet connection, deposit and withdraw on Polygon.', live: 'https://tad-vault.vercel.app/', img: '/archive/tad-token.jpg' },
  { name: 'Oracle Grupo', kind: 'Business dashboard', note: 'Real time reporting for metrics and equipment data.' },
  { name: 'Million Dollar Crypto Homepage', kind: 'Web3 platform', note: 'An ad grid of 1,000+ spaces with on-chain purchases.' },
  { name: 'The Menu Portal', kind: 'Membership platform', note: 'Vendor portals, vouchers, wallet and admin panels.', live: 'https://themenuportal.co.za/' },
  { name: 'EAT APP', kind: 'Restaurant platform', note: 'Discovery, QR ordering, loyalty and merchant screens.' },
  { name: 'Brandit Labs', kind: 'Agency platform', note: 'Front end, design system and client showcases.', live: 'https://brandit-lab.com/', img: '/archive/brandit-labs.jpg' },
  { name: 'PLHH', kind: 'DAO and metaverse', note: 'Land allocation, voting and wallet connection.', live: 'https://plhh.world/', img: '/archive/plhh.jpg' },
  { name: 'DecimalsRebuilt', kind: 'NFT platform', note: 'Minting with whitelist checks on ERC-721A.' },
  { name: 'Toolvio', kind: 'Enterprise management', note: 'Offline first sync, audit logs and version rollback.' },
  { name: 'Depend AI', kind: 'AI consultancy', note: 'Responsive pages and interactive service workflows.', live: 'https://www.depend.ai/', img: '/archive/depend-ai.jpg' },
  { name: 'Aegean Taxi', kind: 'Transport booking', note: 'Booking and dispatch with flight status and messaging.' },
  { name: 'Cross Road Adventures', kind: 'Tourism platform', note: 'Expedition booking, itineraries and admin dashboards.', live: 'https://crossroadsadventure.earth/' },
  { name: 'Sweden Relocators', kind: 'Relocation platform', note: 'Client onboarding and permit status tracking.', live: 'https://swedenrelocators.se/', img: '/archive/sweden-relocators.jpg' },
  { name: 'Contiamo', kind: 'Analytics platform', note: 'Front end modernisation, 40% faster.' },
  { name: 'Steth', kind: 'E-commerce', note: 'Storefront, browsing, persistent cart and checkout.', live: 'https://www.stethset.com/', img: '/archive/steth.jpg' },
  { name: 'WiScribbles', kind: 'Online notary', note: 'WebRTC notary sessions, signatures and Stripe.', live: 'https://wiscribbles.com/en', img: '/archive/wiscribbles.jpg' },
  { name: 'Talent Job Seeker', kind: 'Blockchain talent', note: 'Verified profiles and skill badges on IPFS.', live: 'https://talenttest.skillsphere.pro/', img: '/archive/talent-job-seeker.jpg' },
  { name: 'Keys With Kimolyn', kind: 'Real estate', note: 'Property search and a mortgage calculator.', live: 'https://keyswithkimolyn.com/', img: '/archive/keys-with-kimolyn.jpg' },
  { name: 'The Wild Guardians', kind: 'Web3 gaming', note: 'Staking, NFT marketplace and token rewards.', live: 'https://thewildguardians.netlify.app/', img: '/archive/the-wild-guardians.jpg' },
];

export const me = {
  intro:
    'A UI/UX designer and frontend engineer in Islamabad. I take technical products, mostly security and SaaS, and make them easy to read through clear interfaces, story and motion.',
  about:
    'I design and build digital products end to end: user flows and information architecture first, then wireframes, prototypes, a design system and the production front end. Over two years that has meant more than thirty products for clients in security, SaaS, legal tech, e-commerce, AI and Web3.',
  name:
    'Imran comes from the Arabic ʿumrān: building, settling land, making a place where people live. Islamabad, where I work, was drawn on paper before it was built: lettered rows of square sectors, each split into four quarters around a market at its centre, with green belts between them. This site borrows that plan. Every project is a plot with an address.',
  skills: [
    { name: 'UX design', items: ['User research', 'User flows', 'Information architecture', 'Wireframing', 'Usability testing', 'Journey mapping'] },
    { name: 'UI and visual', items: ['High fidelity prototypes', 'Design systems', 'Component libraries', 'Typography', 'Layout and grids', 'Accessibility'] },
    { name: 'Interaction and motion', items: ['Micro-interactions', 'Scroll driven stories', 'Animated landing pages', '3D and WebGL scenes', 'Dashboards and data'] },
    { name: 'Front end', items: ['TypeScript', 'React and Next.js', 'Tailwind CSS', 'GSAP and three.js', 'Node.js and REST', 'Firebase and Supabase'] },
  ],
  experience: [
    { when: '2026', who: 'DigiInn360', what: 'Product design and front end', note: 'Seven security product sites' },
    { when: '2024 to now', who: 'RubrixCode', what: 'Frontend engineer, part time', note: '20+ client products' },
    { when: '2024', who: 'SEAL Lab', what: 'Web development intern', note: '15+ features shipped' },
    { when: 'Before', who: 'Fiverr and Upwork', what: 'Freelance design and build', note: 'Websites and web apps' },
    { when: '2022 to 2026', who: 'FAST NUCES', what: 'BS Software Engineering', note: 'Islamabad' },
  ],
};

export const bySlug = (slug: string) => projects.find((p) => p.slug === slug);
export const nextOf = (slug: string) => projects[(projects.findIndex((p) => p.slug === slug) + 1) % projects.length];
/** Plot address on the plan: series letter is the row, the serial's number is the sector. */
export const codeOf = (p: Project) => `${p.series}-${Number(p.serial.slice(1))}`;
export const rowName = { A: 'Row A, 2026: security products for DigiInn360', B: 'Row B, 2024/25: client sites' } as const;
