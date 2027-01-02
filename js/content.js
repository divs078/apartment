/* ============================================================
   divya's apartment — ALL the words on the site live here.
   Edit this file to add jobs, trips, posts, books, etc.
   You never need to touch the game code.

   Anything marked  placeholder: true  shows up on the site with a
   dashed "add yours" style so visitors (and you) can tell it's
   not filled in yet. Delete the flag once you've written it.
   ============================================================ */

/* ---------- about me (the photo frame on the desk) ---------- */
// the about me panel
export const about = [
  "hi! i'm divya. i moved to new york after college, and i'm currently navigating post-grad life, building in tech, and figuring out how to make an impact.",
  'i work at microsoft on a customer incubations team for SAP, where i do a lot of agent building and security work.',
  "i'm passionate about making an impact through tech policy. in 2024 i was a generative AI policy fellow with paragon, and right now i'm also interning at My Capitol, a startup bringing AI to mobilizing voters.",
  "on the side, i'm always picking up new hobbies. outside of my day job i work in wedding planning and fashion tech. i recently signed up for a half marathon, and i love yoga, dance and learning new instruments.",
];

/* ---------- the quick hello on the welcome screen, before anything else ---------- */
export const welcome = {
  title: 'hi, i’m divya!',
  text: 'i work in AI and product in new york. when i’m not working, you’ll probably find me running, dancing or planning my next trip. welcome to my little apartment!',
};

/* ---------- what i say the first time you talk to me. {name} = what the visitor told us (it's left out if they didn't) ---------- */
export const intro = [
  "oh, hi, {name}! didn't see you there!",
  "i'm currently navigating life in new york, building things in tech, and trying to figure out what i want to do with the rest of my life.",
  'i love exploring new places, and have a habit of picking up approximately seventeen hobbies at once.',
  "right now i'm convincing myself i'll finally get good at guitar.",
];

/* ---------- the rest of what i say ---------- */
export const chat = {
  wave: 'come say hi!',
  again: ['hi again, {name}! make yourself at home.'],
  askTour: 'oh, do you want a tour?',
  quickTour: 'the quick tour (5 stops)', fullTour: 'the whole place (20 stops)', whichTour: ['do you want the quick tour, or the whole place?'], noTour: 'i’ll look around myself', askCoffee: 'could i get a coffee?',
  no: ['of course! open anything that catches your eye, and come find me if you want a coffee ✦'],
  makingCoffee: 'one second, making your coffee…',
  coffee: ['here you go, {name}! one blackberry latte.'],
  swap: { desk: 'oh, take my chair!', read: 'the bean bag’s all yours!', keys: 'your turn on the keys!' },
  quick: ['laptop', 'product', 'cork', 'sewing', 'letters'],   // the quick tour: which of the stops below, in this order
  quickEnd: ['that’s the quick version, {name}! the rest of the apartment is yours to explore, and there’s a dachshund to pet ✦'],
  // the tour, in order: every object in the apartment. at: the object ("look closer" opens it). act: what i do there (see js/actions.js)
  tour: [
    { at: 'photo', text: 'that’s me! i moved to new york after college, and i’m figuring out post-grad life while building in tech.' },
    { at: 'laptop', act: 'desk', text: 'this is my desk. i’m at microsoft, where i do a lot of agent building and security work. every job + internship is on the laptop.' },
    { at: 'product', act: 'desk', text: 'the second monitor is my product work, like wear whatever, which finds your style in what you already save.' },
    { at: 'win_office', text: 'every window in here shows new york’s real weather right now. my favorite spots in the city are here too.' },
    { at: 'letters', text: 'the letter tray! if you ever want to reach me, this is how.' },
    { at: 'gt', text: 'my georgia tech pennant. i graduated in december 2025, was president of product @ gt, and directed a 1,000+ person hackathon.' },
    { at: 'coffee', act: 'coffee', text: 'the coffee bar! i worked as a barista in college, and these days i mostly make coffee for friends. here, have a blackberry latte.' },
    { at: 'map', text: 'everywhere i’ve been is coloured in. i spent two months backpacking solo in southeast asia.' },
    { at: 'finance', text: 'the finance cabinet: my fintech projects, some venture capital, and teaching financial literacy.' },
    { at: 'wedding', text: 'the wedding planning table! i work with big and small wedding planning companies, both day-of and longer term.' },
    { at: 'cork', text: 'this is the nook. the corkboard has my tech and society work: AI policy, hackathons, and projects like data twin.' },
    { at: 'books', act: 'read', text: 'my reading corner! what i’m reading goes on the bookshelf, and the bean bag is the best seat in the apartment.' },
    { at: 'rack', text: 'my closet! ever since moving to new york i’ve been getting more and more into fashion. you can pick my outfit here, too.' },
    { at: 'sewing', text: 'the sewing table is where my fashion tech lives. i worked at new york fashion week in 2025.' },
    { at: 'running', text: 'my running shoes. i could never run more than a mile, and now i’m signed up for a half marathon on march 7.' },
    { at: 'music', act: 'keys', text: 'i’ve played piano, violin and guitar, and i still pick them back up sometimes. there are videos!' },
    { at: 'yoga', act: 'yoga', text: 'i practice yoga regularly, mostly at corepower. my 2027 goal is a handstand.' },
    { at: 'climb', text: 'the climbing wall! i got into climbing in college, and i love hiking too. next goal: everest base camp.' },
    { at: 'dance', act: 'dance', text: 'and the dance studio! i grew up on kathak and trained for 15 years. now i take classes all around new york. dance with me!' },
    { at: 'bed', act: 'sleep', text: 'last one: my bedroom, where i think about everything right before i fall asleep.' },
  ],
  tourEnd: ['that’s the whole place, {name}! stay as long as you like, and come find me if you want a coffee ✦'],
};

/* ---------- contact (the letter tray) ---------- */
export const contact = [
  { label: 'email', href: 'mailto:divs078@gmail.com', text: 'divs078@gmail.com', icon: '✉' },
  { label: 'linkedin', href: 'https://www.linkedin.com/in/divyaasharmaa/', text: 'in/divyaasharmaa', icon: 'in' },
  { label: 'github', href: 'https://github.com/divs078', text: 'github.com/divs078', icon: '⌘' },
  { label: 'substack', href: 'https://substack.com/@divyasharma0784', text: '@divyasharma0784', icon: '✎' },
];

// product @ gt shows up in two places: the laptop (work) and the second monitor (product)
const productAtGT = "Scaled Georgia Tech's product management club to 600+ members and grew project applications 10x, from about 50 to 500. Managed 6 client projects and 14-week roadmaps for about 50 fellows across Google, Microsoft, Coca-Cola, UPS and Home Depot.";

/* ---------- work (the laptop): internships + full-time ----------
   type: 'fulltime' | 'internship' | 'research' | 'leadership' | 'role'
   dates are 'YYYY-MM'; end: null means present */
export const work = [
  { org: 'Microsoft', team: 'Customer Solutions and Incubations', role: 'Technical Program Manager', type: 'fulltime', start: '2026-03', end: null, text: 'On a customer incubations team for SAP, doing a lot of agent building and security work.', tags: [] },
  { org: 'Microsoft', team: 'Customer Solutions and Incubations', role: 'Technical Program Management Intern', type: 'internship', start: '2025-05', end: '2025-08', text: '', tags: [] },
  { org: 'Emory University', role: 'Machine Learning Researcher', type: 'research', start: '2025-01', end: '2025-05', text: 'Studied brain reward pathways and built Unity-based environments for behavioral experiments.', tags: ['machine learning', 'neuroscience', 'unity'] },
  { org: 'Product @ GT', role: 'President', type: 'leadership', start: '2024-08', end: '2025-06', text: productAtGT, tags: ['product management', 'leadership'] },
  { org: 'Adversarial Risk Management', role: 'Software Engineer + Product', type: 'role', start: '2024-08', end: '2024-12', text: 'First product hire helping build an enterprise threat-profiling platform for cyber risk.', tags: ['cybersecurity', '0 → 1 product'] },
  { org: 'Microsoft', team: 'Customer Solutions and Incubations', role: 'Technical Program Management Intern', type: 'internship', start: '2024-05', end: '2024-08', text: '', tags: [] },
  { org: 'Georgia Tech VIP Program', role: 'NLP Researcher', type: 'research', start: '2023-08', end: '2024-05', text: 'Explored how language models can guide robotic systems.', tags: ['NLP', 'robotics'] },
  { org: 'Engageware', role: 'Product + Software Engineering Intern', type: 'internship', start: '2023-06', end: '2023-08', text: 'Worked on data analysis and product features improving customer service workflows.', tags: ['data analysis', 'product'] },
  { org: 'MACH37 Cyber Accelerator', role: 'Product Development Intern', type: 'internship', start: '2023-04', end: '2023-08', text: 'Learned product strategy and diagramming while supporting cybersecurity startups.', tags: ['product strategy', 'cybersecurity'] },
  { org: 'Bayside Professional Services', role: 'Business Development Intern', type: 'internship', start: '2021-08', end: '2022-03', text: 'Helped pursue government contracts and built a nonprofit grant pipeline.', tags: ['business development', 'grants'] },
];

// wear whatever shows up in two places: the second monitor (product) and the sewing table (fashion tech)
const wearWhatever = { title: 'Wear Whatever', date: 'dec 2026', repo: 'https://github.com/divs078/wear-whatever', demo: 'https://divs078.github.io/wear-whatever/',
  // the longer version ("read the story"): each part is a heading, some text, and maybe a picture
  story: [
    { h: 'the problem', text: 'I buy too many clothes, and not always intentionally. It’s easy to save hundreds of outfits without noticing what they have in common, so I wanted something that shows me what I already like before I buy more.' },
    { h: 'how it works', text: 'You save outfits you’d wear, and it sums up your style in three words.', img: 'images/wear-whatever/save.webp', alt: 'a board of illustrated outfits with three saved' },
    { h: 'the biggest change: no verdicts', text: 'An early version was called “Is this me?” and could answer “Not really you”. I didn’t want an app telling people what they should wear, so I changed the name and the answers. Now the furthest it goes is “Something new for you”, with the reasons why.', img: 'images/wear-whatever/compare.webp', alt: 'a pink floral dress described as something new for you, with reasons' },
    { h: 'letting you disagree', text: 'Every word links back to the outfits behind it. If one isn’t you, take it out, and the colors, suggestions and comparisons all update.', img: 'images/wear-whatever/correct.webp', alt: 'each style word with the outfits behind it and a not me button' },
    { h: 'two more choices', text: 'No closet photos: your style comes from outfits you’ve saved, not from photographing everything you own. And secondhand first: suggestions open searches on eBay, Depop and Vinted.' },
    { h: 'what’s still open', text: 'The live demo uses 24 illustrated outfits. The full version uses AI to read real boards, and I haven’t measured how well it does that with users yet.' },
  ] };

/* ---------- product (the second monitor on the desk) ----------
   projects: { title: '...', date: '...', text: 'what it is + what i did', repo: 'https://github.com/…', demo: 'https://…' }
   leadership: { title: '...', org: '...', date: '...', text: '...' } */
export const product = {
  projects: [
    { ...wearWhatever, text: 'I buy too many clothes, and not always intentionally, so I built a tool that finds your style in what you already save. It’s easy to save hundreds of outfits without noticing what they have in common. Wear Whatever describes your taste, lets you correct it, and shows how something new compares before you buy it. No closet photos needed.' },
    { title: 'Keep in Touch on LinkedIn', date: 'jan 2027', text: 'A LinkedIn product brief proposing an AI-assisted way to choose the professional relationships that matter and prompt thoughtful follow-ups. The concept covers the problem, competitive landscape, user flow, AI guardrails, success metrics and MVP scope.', site: 'https://divyasharma0784.substack.com/p/e176ba41-979d-44a6-b3b8-2fedeaec21a9' },
  ],
  leadership: [
    { title: 'President', org: 'Product @ GT', date: 'aug 2024 – jun 2025', text: productAtGT },
  ],
  placeholder: 'product case studies, specs + repos go here.',
};

/* ---------- Georgia Tech (the pennant by the desk) ---------- */
export const georgiaTech = {
  title: 'my years at georgia tech', date: 'graduated dec 2025',
  // each line: ['bold part', 'the rest']
  sections: [
    { name: 'the really big things', points: [
      ['product @ gt', 'president of a 600+ member product management club'],
      ['startup exchange', 'directed a 1,000+ attendee hackathon'],
      ['my first policy experiences', 'paragon and the technology association of georgia'],
      ['develop for good', 'led a team of 10+ building an app to report child abuse cases in nigeria'],
      ['internships + roles', 'microsoft, adversarial risk management, engageware and MACH37'],
      ['machine learning research', 'emory university'],
    ] },
    { name: 'on campus', points: [
      ['NLP research, VIP program', 'explored how language models can guide robotic systems (aug 2023 – may 2024)'],
      ['student government', 'IT team lead (jan 2023 – jan 2024)'],
      ['society of women in business (SWIB)', 'alumni relations PM, planning events. also went to the stanford GSB women’s leadership conference with SWIB (mar 2025)'],
      ['alpha kappa psi', 'two director roles: one working on our investment portfolio, one planning brotherhood events. i also built software for the chapter'],
      ['ATL tamasha', 'marketing director'],
      ['female founders, CREATE-X + idea to prototype', 'built a platform that uses LLMs to show the news from multiple perspectives, to help people avoid bias'],
    ] },
  ],
  more: 'there’s more on these at my desk (work) and on the corkboard (tech and society).',
};

/* ---------- barista (the coffee bar) ---------- */
export const barista = {
  about: [
    "i worked as a barista in college, something i'd wanted to do for a long time. i loved chatting with the regulars and setting the mood of the place.",
    'these days i mostly make coffee for friends.',
  ],
  order: { name: 'blackberry latte', where: 'birch coffee, new york' },   // my go-to right now
  spots: [         // coffee shops i like: { name, where }
    { name: 'stumptown coffee roasters', where: 'ace hotel lobby, new york' },
  ],
  drinks: [],      // { name: 'iced oat latte', how: 'double shot, oat milk, a little vanilla' }
};

/* ---------- wedding planning work (the planning table + easel) ----------
   never add guest names, addresses, budgets or contracts */
export const wedding = {
  about: [
    'i work with big and small wedding planning companies, both day-of and longer term.',
  ],
  companies: ['Events by C', 'Shagun Weddings', 'Weddings by ROMA', 'Tum Hi Ho Events', 'Pearls Events and Co'],
  lessons: [       // keep these general: nothing that could point to a real couple or family
    { title: 'when someone is missing', text: 'if a bride’s father has recently passed, traditions like the walk down the aisle or the father-daughter dance get heavy. ask her early and in private what she wants: someone else in his place, a quiet tribute, or skipping it. then tell the DJ and photographer, so nobody asks where he is on the day.' },
    { title: 'two faiths, one wedding', text: 'at a hindu-muslim wedding, the pheras and the nikah each carry their own meaning, so neither should feel like the add-on. ask both families what can’t be left out and what they’re nervous about. a lot of the worry is about whether their side will be respected.' },
    { title: 'rain', text: 'the backup plan has to be one the couple would actually like, so walk them through it weeks before. set a time to make the call and stick to it. on the day, let them be sad about it for a minute before you start fixing things.' },
    { title: 'stakeholder management', text: 'an argument about the guest list or the flowers is often about someone feeling left out. find out who makes the final call, but also find out what each parent cares about most, and give them a real part in that.' },
    { title: 'design', text: 'a mood board shows what a couple likes, not why. ask about the why, because a grandmother’s sari or a flower from home matters more than matching the picture. then check it against the season, the budget and the room’s actual light.' },
    { title: 'timelines', text: 'plan backwards from the ceremony, and leave extra time around hair, makeup and family photos. some of that time is for the emotional parts too, like a parent seeing the couple dressed for the first time. you can’t rush that.' },
    { title: 'day-of calm', text: 'give every vendor one person to call, and it shouldn’t be the couple. most problems can be fixed quietly and mentioned later. if it changes something they really care about, tell them right away, and bring a solution.' },
  ],
  boards: [],      // { title: 'spring garden palette', colors: ['#f6efe2', '#d48e8e', '#8fa77d'], note: '...' }
};

/* ---------- finance (the green cabinet): no balances, ever ---------- */
export const finance = {
  learningIntro: 'i’ve been investing for a while, but I’ve always wondered how people actually build the models behind trading decisions. so I started experimenting with a few simple strategies and built this project to help me understand how they work — and to learn out in the open.',
  learning: [
    {
      title: '1. what is a trading model?',
      text: 'A trading model turns data into a repeatable decision. It usually combines a data source, one or more features, a signal, risk rules, and an execution step. A model makes probabilities clearer, but it can never guarantee a profit.',
      takeaway: 'A good model is a rule you can explain.',
    },
    {
      title: '2. trend following',
      text: 'Trend-following models look for prices that are moving consistently in one direction and try to stay with that direction. A moving average can act as a simple trend filter: for example, hold an asset when its monthly close is above its 10-month average.',
      takeaway: 'Trend models can lag reversals.',
    },
    {
      title: '3. position sizing',
      text: 'Position sizing decides how much to buy or sell. One common approach is to limit the amount at risk. If you would accept losing $100 and a stop is $2 away from entry, the model might buy no more than 50 shares before other limits.',
      takeaway: 'Risk should come before the signal.',
    },
    {
      title: '4. backtesting',
      text: 'Backtesting applies a strategy to historical data. A trustworthy test includes fees, realistic fills, out-of-sample periods, and no look-ahead bias. Excellent historical results can still be caused by overfitting.',
      takeaway: 'Past performance is evidence, not certainty.',
    },
  ],
  projects: [
    { title: 'Equitable Mortgage Lending', date: 'jan – may 2025', text: 'Can a loan approval model be both accurate and fair? On a team of five, we trained three machine learning models on nearly 900,000 public mortgage records, and I built one of them (Naive Bayes). The most accurate model, at 73%, approved some racial groups far less often than others. The fairest dropped to 66%.',
      repo: 'https://github.com/divs078/mortgage-lending-fairness' },
    { title: 'investing dashboard', date: '', text: 'a read-only dashboard for keeping an eye on my own portfolio.' },
    { title: 'learning about trading models & algorithms', date: 'jan 2027', text: 'A personal project started from a simple question: how do people turn market data into trading decisions? I’ve been investing for a while, so I started building and experimenting with two small models — a five-minute SPY momentum strategy and a monthly diversified trend-following strategy — as a way to teach myself. The tool includes dry-run and paper-trading safeguards so learning does not require real-money trading.',
      repo: 'https://github.com/divs078/trading-model-edu', demo: '' },
  ],
  venture: [
    { title: 'Sector Head, Space Tech', org: 'Georgia Tech Venture Capital', date: '', text: 'We spent the semester researching the space tech field, then pitched a company in it.' },
    { title: 'Venture Capital Scout', org: 'GoAhead Ventures', date: 'may – aug 2024', text: 'Sourced early-stage startups and analyzed emerging trends across the startup ecosystem.' },
  ],
  // never add names, places or stories about the people you help
  volunteering: { title: 'financial literacy for domestic violence survivors', text: 'In high school and early college, I volunteered at domestic violence shelters, teaching financial literacy to survivors. I’m currently looking for opportunities to do this in New York too.' },
};

/* ---------- travel (the world map) ----------
   just add a name and it gets coloured in. soon = trips that haven't happened yet (amber). */
export const places = {
  countries: ['usa', 'canada', 'mexico', 'guatemala', 'england', 'france', 'monaco', 'belgium', 'netherlands', 'italy', 'vatican city', 'austria', 'czech republic', 'hungary', 'ethiopia', 'india', 'vietnam', 'indonesia'],
  soon: ['spain', 'portugal', 'morocco'],
  states: ['alabama', 'california', 'delaware', 'florida', 'georgia', 'illinois', 'maryland', 'massachusetts', 'nevada', 'new jersey', 'new york', 'north carolina', 'pennsylvania', 'south carolina', 'tennessee', 'texas', 'virginia', 'washington', 'west virginia'],
  tiny: { monaco: [43.7, 7.4], 'vatican city': [41.9, 12.45] },   // too small to colour in, so they get a dot: [lat, lon]
};
/* trip blog posts. write the story in post (leave a blank line between paragraphs). photos: ['images/travel/austin-1.jpg', ...]
   until there's a post, clicking the trip shows a placeholder. */
export const trips = [
  // notes for now, to be fleshed out
  { title: '2 months solo backpacking in SE asia', dates: 'jan – feb 2026', status: 'visited', photos: [], post: `
hostels: learning to be happy in my own company.

ubud: really enjoying the history and the yoga.

canggu: surfing until i was physically exhausted, and leaning on myself.

ha giang: feeling homesick, and trusting myself anyway.

hanoi: immersing myself.

india: my first time going without my parents, and reconnecting with my grandparents.

and the less glamorous part: i got food poisoning and ended up in the hospital.
` },
  { title: 'guatemala', dates: 'apr 2026', status: 'visited', post: '', photos: [], hiking: true },
  { title: 'death valley + vegas', dates: 'jan 2025', status: 'visited', post: '', photos: [] },
  { title: 'visiting college friends, one year post-grad', where: ['savannah', 'charlotte', 'philly', 'austin'], dates: '', status: 'visited', post: '', photos: [] },
  { title: 'spain, morocco + portugal', dates: '', status: 'upcoming', post: '', photos: [] },
];

/* ---------- climbing + hiking (the climbing wall + boots) ---------- */
export const outdoors = {
  about: [
    "i love hiking outdoors, and a lot of it happens on trips: mount batur in bali, guatemala, and the trails at mount rainier and death valley.",
    "i also rock climb. i got into it in college, and it gave me so much community and confidence. i've climbed outdoors in georgia, central park and squamish, and now i want to get back into it in new york.",
  ],
  nextGoal: 'everest base camp',
  hikes: [         // { name, where, date: 'apr 2026', note: '...' }
    { name: 'Old Rag', where: 'shenandoah, virginia' },
    { name: 'Mount Batur', where: 'bali, indonesia' },
    { name: 'Mount Rainier National Park', where: 'washington' },
    { name: 'Death Valley National Park', where: 'california' },
    { name: 'Grayson Highlands State Park', where: 'virginia' },
    { name: 'Muir Woods', where: 'california' },
  ],
  placeholder: 'favorite trails + summit stories. (trips marked hiking: true on the map show up here too.)',
};

/* ---------- studio hobbies ---------- */
export const dance = {
  about: [
    "dance has always been an outlet for me, and a great community.",
    "i grew up on kathak. i trained for 15 years with guru uttara bhave and earned a diploma from bharati vidyapeeth university.",
    "in college i danced and choreographed a little. now i'm back to being a beginner, taking classes around new york and trying styles i've never done before.",
  ],
  videos: [        // youtube links play right in the panel. add text: '...' for a short note
    { title: 'O Rey Chhori', style: '', url: 'https://youtu.be/UlQaAVx2AgM' },
    { title: 'my TEDx talk on feminism in dance', style: 'TEDxUStreetWomen', text: 'in high school, i gave a TEDx talk about feminism in dance. some of the choreographies i learned had outdated ideas about gender, so i performed a feminist version of a well-known one.', url: 'https://youtu.be/xMqDb2yFjf8' },
  ],
  placeholder: 'videos + choreography go here.',
};
export const yoga = {
  status: 'i practice regularly, mostly at corepower. i’ve also done retreats in bali and guatemala, and i’d love to do one in india next. eventually i want to get certified to teach.',
  goal: 'a handstand',
  retreats: [      // { name, where, soon: true for ones i still want to do }
    { name: 'the yoga barn', where: 'bali, indonesia' },
    { name: 'eagle’s nest', where: 'guatemala' },
    { name: 'india', where: '', soon: true },
  ],
  flows: [],       // { name: 'morning flow', steps: ['child’s pose', 'cat-cow', ...] }
};
export const running = {
  status: 'i’ve been running around new york a lot lately. before this, i could never in my life run more than a mile. it’s been a really good example of how the results come if you do the work. i still got discouraged, but i learned i couldn’t focus on the results, just on my effort.',
  next: { name: 'half marathon', date: 'march 7', note: 'signed up!' },
  route: { name: 'central park', note: 'my favorite place to run.' },
  log: [],         // { date: 'jan 4', note: 'first 8 miler!' }
  races: [],       // { name: '...', date: '...', note: '...' }
};
export const music = { about: "i've played piano, violin and guitar, and i still pick them back up sometimes." };
export const instruments = [   // videos: files in assets/guitar, with a poster image
  { id: 'guitar', icon: '🎸', name: 'guitar', status: '', text: '',
    videos: [{ src: 'assets/guitar/guitar-1.mp4', poster: 'assets/guitar/guitar-1.jpg' }, { src: 'assets/guitar/guitar-2.mp4', poster: 'assets/guitar/guitar-2.jpg' }] },
];

/* ---------- the nook ---------- */
export const policy = {
  substack: 'i write about this stuff sometimes on my substack',   // the link itself is in contact, above
  work: [
    { title: 'Intern', org: 'My Capitol', date: 'oct 2026 – now', text: 'A startup bringing AI to mobilizing voters.', site: 'https://mycapitol.ai/' },
    { title: 'Generative AI Policy Fellow', org: 'Paragon', date: 'mar – jun 2024', text: 'Worked with the Georgia government to draft policies on generative AI, affecting over 40,000 state employees. Reviewed 85+ national and international policies to create educational resources that help lawmakers make informed decisions.' },
    { title: 'Technology Policy Intern', org: 'Technology Association of Georgia', date: 'jun – aug 2023', text: 'Researched how technology policy varies across states and summarized insights for policy discussions.' },
  ],
  community: [
    { title: 'Director of Hackathons', org: 'Startup Exchange', date: 'jun 2023 – jan 2025', text: 'Directed a 1,000+ attendee hackathon with the UN, leading a 20-person team across logistics, judging, marketing and finance. Raised $30K and brought in over 10 partners through outreach, grant writing and pitching.' },
    { title: 'Product Manager', org: 'Develop for Good', date: 'dec 2023 – mar 2024', text: 'Led a team of 10+ and worked directly with the client to build a mobile app in React for reporting child abuse cases in Nigeria.' },
  ],
  // write-ups + links (shown on the cork board): { title: '...', date: 'jan 2027', url: 'https://…', text: 'a short blurb' }
  writeups: [],
  // tech-for-good projects (shown on the cork board). add text: '...', repo: '...' (github) and demo: '...'
  projects: [
    { title: 'Data Twin', date: 'mar 2026', text: 'See who the algorithm thinks you are. Data Twin analyzes your own Google and TikTok data exports to show your top interests, how they shift over time, which of eight personas you match, and how easy you are to profile. Built with React, FastAPI and machine learning.', repo: 'https://github.com/divs078/DataTwin', demo: 'https://data-twin.vercel.app' },
  ],
};

// what i'm reading (the bookshelf)
export const reading = {
  now: [           // { title: '...', author: '...', note: 'why i picked it up' }
    { title: 'The Hiroshima Men', author: 'Iain MacGregor' },
  ],
  finished: [      // { title: '...', author: '...', note: 'one-line review', stars: 4 }
    { title: 'Convenience Store Woman', author: 'Sayaka Murata' },
    { title: 'Kitchen Confidential', author: 'Anthony Bourdain' },
    { title: 'Homegoing', author: 'Yaa Gyasi' },
    { title: 'When Breath Becomes Air', author: 'Paul Kalanithi' },
    { title: 'Pachinko', author: 'Min Jin Lee' },
  ],
  wishlist: [],
  // the tech policy reading list: books, then articles (url makes a link)
  policy: [
    { title: 'Recoding America', author: 'Jennifer Pahlka', note: 'why government struggles with technology, and how it could do better.' },
    { title: 'AI Snake Oil', author: 'Arvind Narayanan + Sayash Kapoor', note: 'what AI can do, what it can’t, and how to tell the difference.' },
    { title: 'Unmasking AI', author: 'Joy Buolamwini', note: 'bias in facial analysis, and who gets a say in the algorithms that affect them.' },
  ],
  articles: [
    { title: 'AI as Normal Technology', author: 'Arvind Narayanan + Sayash Kapoor · 2025', note: 'the case for treating AI like electricity or the internet, not a superintelligence.', url: 'https://knightcolumbia.org/content/ai-as-normal-technology' },
    { title: 'We Looked at 78 Election Deepfakes', author: 'Sayash Kapoor + Arvind Narayanan · 2024', note: 'why political misinformation isn’t mainly an AI problem.', url: 'https://knightcolumbia.org/blog/we-looked-at-78-election-deepfakes-political-misinformation-is-not-an-ai-problem' },
    { title: 'Machine Bias', author: 'ProPublica · 2016', note: 'an investigation into the risk scores used in criminal sentencing.', url: 'https://www.propublica.org/article/machine-bias-risk-assessments-in-criminal-sentencing' },
  ],
};

/* ---------- before i fall asleep (the bed): things i think about at night, little blog posts ----------
   { title: '...', date: 'jan 2027', text: 'paragraph one\n\nparagraph two', tags: ['nyc'] } */
export const thoughts = [];

/* ---------- the closet ---------- */
export const fashion = {
  about: "i worked at new york fashion week in 2025, and ever since moving to new york i've been getting more and more into fashion tech.",
  moments: [{ title: 'New York Fashion Week', date: '2025' }],
  interests: ['fashion technology', 'fashion-tech startups & products', 'AI-powered fashion experiences', 'digital wardrobes', 'personal styling technology', 'consumer behavior & fashion'],
  // fashion tech projects: { title: '...', date: '...', text: '...', repo: 'https://github.com/…', demo: 'https://…' }
  projects: [
    { ...wearWhatever, text: 'I buy too much, sometimes without really thinking about it, so I made an AI stylist that helps you shop with more intention and never tells you what not to wear. Save outfits you love and it sums up your style in three words, then suggests secondhand pieces to match. The full version uses AI to read screenshots of your own boards.' },
  ],
  designs: [],     // designs (sewing table): { title: '...', image: 'images/designs/….jpg', note: '...' }
  outfits: [],     // outfit ideas (clothing rack): { title: '...', note: '...' }
};
// the outfits you can change into at the clothing rack (rendered in blender)
export const wardrobe = [
  { id: 'cozy', name: 'cozy', note: 'rose cardigan, white tank, grey sweats' },
  { id: 'work', name: 'work', note: 'navy suit + loafers' },
  { id: 'studio', name: 'yoga', note: 'matching green set + sneakers' },
  { id: 'kathak', name: 'kathak', note: 'teal anarkali, pink dupatta, gold borders' },
  { id: 'fashion', name: 'fashion week', note: 'camel coat, all black, burgundy boots + mini bag' },
];

/* ---------- the windows: nyc ---------- */
export const nyc = {
  places: [        // { name, where, note, icon }
    { name: 'Hangawi', where: 'koreatown', note: 'my favorite: a vegetarian korean restaurant.', icon: '🥢' },
    { name: 'Birch Coffee', where: '', note: 'i love the blackberry latte.', icon: '☕' },
    { name: 'Apollo Bagels', where: '', note: 'basic, but i love them.', icon: '🥯' },
    { name: 'Tasti D-Lite', where: '', note: 'for something sweet after dinner.', icon: '🍦' },
    { name: 'Bungalow', where: 'east village', note: "vikas khanna's restaurant. i tried it recently.", icon: '🍛' },
    { name: 'Pocha 32', where: 'koreatown', note: 'a korean pub.', icon: '🍶' },
    { name: 'Central Park', where: '', note: 'my favorite place to run lately, of course.', icon: '🌳' },
  ],
  beli: 'divs078',
  bucketList: [    // set done: true to tick one off
    { text: 'coney island', done: false },
    { text: 'all five boroughs', done: false },
    { text: 'the roosevelt island tram', done: false },
    { text: 'see the rockettes', done: false },
    { text: 'the met and moma', done: false },
    { text: 'new york fashion week, but this time as a local', done: false },
    { text: 'walk the brooklyn bridge at sunrise', done: false },
    { text: 'cherry blossoms at the brooklyn botanic garden', done: false },
    { text: 'a summer day on governors island', done: false },
    { text: 'eat my way through jackson heights', done: false },
    { text: 'a jazz night in the village', done: false },
    { text: 'the costume collection at the museum at fit', done: false },
  ],
};
