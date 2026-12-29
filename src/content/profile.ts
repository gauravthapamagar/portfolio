// Every personal fact and line of copy, used by the resume page and the game.
// Confirmed by Gaurav on 23 Dec 2026. Do not add a fact he has not confirmed.

const email = 'gauravthapa926@gmail.com'

const mailto = (subject: string, lines: string[]) =>
  `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(lines.join('\r\n\r\n'))}`

export const profile = {
  name: 'Gaurav Thapa',
  role: 'Software Engineer',
  pageTitle: 'Gaurav Thapa | Software Engineer',

  // Name first since 29 Dec 2026. Approved wording, use it word for word
  start: {
    lead: 'Software engineer. I take ideas all the way to launch.',
    text: 'Play The Climb, or take the shortcut to my resume. No oxygen needed.',
    work: 'View my work',
    play: 'Play The Climb',
    resume: 'View resume',
    contact: 'Contact',
    sceneAlt: 'A mountain trail at sunrise, climbing from a village past pines and a rope bridge to a summit strung with prayer flags.',
  },

  home: {
    nav: { label: 'Main', work: 'Work', resume: 'Resume' },
    work: 'Selected work',
    code: 'More projects',
    experience: 'Experience',
    playNow: 'Start the climb',
  },

  // The home page, in this order. Their pictures are in src/app/_work.
  featured: [
    {
      id: 'candeo',
      title: 'Candeo Himalaya Treks',
      meta: 'Client website, live',
      text: 'A full website for a trekking company. I built it, launched it and maintained it in production.',
      points: ['The client manages treks, destinations, blogs and enquiries', 'Itineraries with altitude charts and galleries'],
      tech: ['Next.js', 'Payload CMS', 'PostgreSQL'],
      link: { label: 'Visit the site', href: 'https://www.candeohimalayatreks.com' },
      alt: 'The Candeo Himalaya Treks home page on a laptop and a phone, with a trek search over a mountain at sunset.',
    },
    {
      // Only what its public App Store page says, plus the role on the resume
      id: 'caregene',
      title: 'CareGene Health',
      meta: 'iPhone, iPad and Apple Watch app, at CareGene AI',
      text: 'It keeps medications, symptoms, visits and records in one place, for everyone you care for.',
      points: ['iOS work in Swift on the app', 'Backend work in Java and Spring Boot'],
      tech: ['Swift', 'Java', 'Spring Boot'],
      link: { label: 'See it on the App Store', href: 'https://apps.apple.com/us/app/caregene-health/id6759856949' },
      alt: 'Three CareGene Health pictures from the App Store: the care team, the welcome screen and the week at a glance.',
    },
    {
      id: 'climb',
      title: 'The Climb',
      meta: 'A 3D game, on this site',
      text: 'My portfolio as a mountain trail. Walk up, and each stop shows a piece of my work.',
      points: ['Runs in the browser, on laptops and phones', 'Works by keyboard or touch'],
      tech: ['TypeScript', 'React', 'Three.js'],
      link: null, // starts the game
      alt: 'The trekker in front of a pagoda temple and brick houses at the start of the trail.',
    },
    {
      id: 'ekchoti',
      title: 'Ekchoti',
      meta: 'Concept, in development. The picture is a simulation.',
      text: 'A payment can go through while the reply gets lost. Pay again, and you might pay twice. Ekchoti is my idea for stopping that.',
      points: ['Every payment carries its own key', 'A key the server has seen before never moves money again'],
      tech: null,
      link: null,
      alt: 'The rope bridge in The Climb, a simulation of the idea behind Ekchoti.',
    },
  ],

  // In trail order, the same order as `stops` in src/app/_start/positions.json
  stopsLabel: 'Stops on the trail',
  stops: [
    { name: 'Trailhead', about: 'Start here' },
    { name: 'Teahouse', about: 'CareGene Health app' },
    { name: 'Broken bridge', about: 'Ekchoti payments' },
    { name: 'Base camp', about: 'Kubernetes pods', simulation: true },
    { name: 'Candeo camp', about: 'Trekking website' },
    { name: 'Summit', about: 'Resume and contact' },
  ],

  // What each stop's old leaf says, in trail order. The summit has its own panel, with the links.
  // CareGene: only what its public App Store page says, plus the role on the resume.
  leaves: [
    {
      title: 'The guide',
      text: 'Gaurav Thapa, software engineer. Six stops lie on this trail, and each one hides a piece of my work.',
      findings: ['Break the seal at every stop to collect all six leaves', 'Works in Java, Swift, Python and TypeScript', 'Open to remote roles and client projects'],
      link: { label: 'View resume', href: '/resume' },
    },
    {
      title: 'CareGene Health',
      text: 'An app for iPhone, iPad and Apple Watch. It keeps medications, symptoms, visits and records in one place, for everyone you care for.',
      findings: ['My part on iOS: work in Swift on the app', 'My part on the backend: Java and Spring Boot', 'On the App Store today'],
      link: { label: 'See it on the App Store', href: 'https://apps.apple.com/us/app/caregene-health/id6759856949' },
    },
    {
      title: 'Ekchoti',
      status: 'Concept, in development. The bridge is a simulation.',
      text: 'A payment can go through while the reply gets lost. Pay again, and you might pay twice. Ekchoti is my idea for stopping that.',
      findings: ['Every payment carries its own key', 'A key the server has seen before never moves money again', 'Carry the parcel across to watch it happen'],
    },
    {
      title: 'Kubernetes pods',
      status: 'Simulation, still being built',
      text: 'Kubernetes keeps copies of an app running. When one falls over, it starts another, and visitors never notice.',
      findings: ['I work with Docker, Kubernetes and CI/CD pipelines', 'These tents will act it out: one falls, another goes up'],
      link: { label: 'See all my skills', href: '/resume#skills' },
    },
    {
      title: 'Candeo Himalaya Treks',
      text: 'A trekking website for a client. It manages treks, destinations, blogs and enquiries.',
      findings: ['Altitude charts, galleries and itineraries', 'Next.js, Payload CMS and PostgreSQL', 'Deployed and maintained in production'],
      link: { label: 'Visit the site', href: 'https://www.candeohimalayatreks.com' },
    },
  ] as { title: string; status?: string; text: string; findings: string[]; link?: { label: string; href: string } }[],

  // The jokes are the approved ones from CLAUDE.md
  game: {
    leaf: {
      sealed: 'You found an old leaf',
      open: 'Break the seal',
      again: 'Read the leaf again',
      close: 'Keep climbing',
      findings: 'Findings',
      count: (found: number) => `${found} of 6 found`,
      number: (stop: number) => `Leaf ${stop} of 6`,
      found: 'Leaf found',
    },
    loading: 'Packing noodles and a backup server...',
    fell: 'Rolled back to the last stable version.',
    sign: ['Summit: 2 hours.', 'Developer estimate: 2 weeks.'],
    idle: 'Taking a tea break? Fair.',
    reached: 'Checkpoint saved',
    next: 'Next:',
    top: 'Top of the trail',
    summit: 'You made it to the top.',
    ring: 'Ring the bell',
    skip: 'Skip',
    links: { email: 'Email', github: 'GitHub', linkedin: 'LinkedIn' },
    map: 'Map',
    mapTitle: 'Trail map',
    mapText: 'Pick a stop to go straight there.',
    close: 'Close',
    simulation: '(simulation)',
    canvas: 'The Climb, a 3D mountain trail. Everything in it is also on the resume page.',
    menu: 'Menu',
    sound: 'Sound',
    music: 'Music',
    effects: 'Effects',
    noSound: 'The sound did not load.',
    paused: 'Paused',
    resume: 'Keep climbing',
    back: 'Back to checkpoint',
    restart: 'Start again from the Trailhead',
    leave: 'Back to the start screen',
    jump: 'Jump',
    // A simulation of the idea behind Ekchoti, which is planned and not built
    bridge: {
      goals: {
        waiting: 'Pick up the payment and carry it across.',
        carrying: 'Carry the payment across.',
        crashed: 'The money moved, but the server crashed before it could reply.',
        answered: 'The server knew the key, so it sent back its first answer. Cross on the new planks.',
        delivered: 'If a reply gets lost, people can safely try again. Nobody pays twice.',
      },
      trace: 'Ekchoti trace',
      status: 'Concept, in development',
      rows: { payment: 'payment', key: 'key', attempt: 'attempt', ledger: 'ledger', result: 'result' },
      sending: 'sending...',
      noReply: 'no reply',
      sameKey: 'same key found, returning the first result',
      entries: (n: number) => (n === 1 ? '1 entry' : `${n} entries`),
      once: 'money moved once',
      retry: 'Retry payment',
      again: 'Retry again',
      broke: 'It worked on my mountain.',
      paid: 'Paid once. Even the yak checked.',
    },
    controls: [
      ['Arrows or WASD', 'Walk'],
      ['Shift', 'Hold to run'],
      ['Space', 'Jump'],
      ['E or Enter', 'Use'],
      ['R', 'Back to checkpoint'],
      ['M', 'Trail map'],
      ['Esc', 'Pause'],
    ],
    touchControls: [
      ['Joystick', 'Walk. Push far to run'],
      ['Tap', 'Walk there, twice to run'],
      ['Jump', 'Jump'],
      ['The prompt', 'Use'],
      ['Map', 'Go to any stop'],
      ['Menu', 'Pause, checkpoint'],
    ],
  },

  resumePage: {
    title: 'Gaurav Thapa | Resume',
    description: 'Work, experience, skills and contact for Gaurav Thapa, software engineer. Open to remote roles and client projects.',
    back: 'Back to home',
    download: 'Download PDF',
    work: 'Work',
    code: 'More projects',
    experience: 'Experience',
    skills: 'Skills',
    education: 'Education',
    contact: 'Contact',
  },

  creditsPage: {
    title: 'Gaurav Thapa | Credits',
    description: 'The music, sounds, fonts, icons and software used in The Climb, with their authors and licences.',
    heading: 'Credits',
    text: 'The mountain, its pictures and the trekker were made for this site. The pictures of client and company work belong to their owners. Everything below was made by other people. Thank you.',
    privacy: 'Privacy',
    privacyText: 'Visits to this site are counted without cookies or names. Your checkpoint and sound volumes are saved only in your own browser.',
  },

  privacyPage: {
    title: 'Gaurav Thapa | Privacy',
    description: 'What this site collects about a visit, why, and when it is deleted.',
    heading: 'Privacy',
    link: 'Read the privacy note',
    text: 'I count visits to learn which links bring people here and what they look at. I do not try to find out who you are.',
    sections: [
      { title: 'What is saved', points: [
        'The pages you open, and clicks on projects, resume, GitHub, LinkedIn and contact links',
        'The site or app you came from, such as Instagram or LinkedIn',
        'Your type of device, your browser and your country',
        'A random number for the visit, which your browser forgets when you close the tab',
        'A code made from your IP address and browser details. It changes every day, and the originals are never saved.',
      ] },
      { title: 'What is not', points: [
        'No tracking cookies, no names or usernames from other apps, and no following you to other sites',
      ] },
      { title: 'How long', points: [
        'Visit records are deleted automatically within 90 days',
      ] },
      { title: 'If you say hi', points: [
        'The name and message you send come to me, with the date. They are stored apart from visit records, are not linked to them, and stay until I delete them.',
      ] },
      { title: 'Who handles it', points: [
        'The site runs on Vercel, whose Web Analytics also counts visits without cookies. Records are stored with Upstash.',
      ] },
    ],
    question: 'Questions, or want something deleted? Email me at',
  },

  hi: {
    title: 'Say hi',
    text: 'Optional. What you type here is sent to me, and is not linked to your visit.',
    name: 'Name or Instagram handle',
    message: 'Message (optional)',
    send: 'Send',
    sending: 'Sending...',
    sent: 'Sent. Thank you for saying hi.',
    failed: 'That did not send. Please try again, or email me.',
    tooMany: 'That is enough for now. Please try again in an hour, or email me.',
    dismiss: 'Hide the say hi box',
  },

  // The joke is the approved one from CLAUDE.md
  notFound: {
    title: 'Gaurav Thapa | Page not found',
    text: 'You left the trail. Even the yak is confused.',
  },

  availability: 'Open to remote roles and client projects.',

  contact: {
    email,
    github: 'https://github.com/gauravthapamagar',
    linkedin: 'https://linkedin.com/in/gauravthapamagar',
    hireMe: {
      label: 'Hire me',
      text: 'For a remote software engineering role.',
      href: mailto('Software engineer role', ['Hi Gaurav,', 'Company and role:', 'Team and time zone:', 'Link to the job post:']),
    },
    startProject: {
      label: 'Start a project',
      text: 'For a website or app you need built.',
      href: mailto('New project', ['Hi Gaurav,', 'What I need built:', 'When I need it:', 'Budget range:']),
    },
  },

  // Made from this file by `node scripts/resume-pdf.mjs`. Run it again after any change here.
  resumePdf: '/Gaurav-Thapa-Resume.pdf' as string | null,
  resumeSummary: 'Software Engineering graduate with hands-on experience across the stack, from Spring Boot microservices to Next.js interfaces. Fast learner who ships production-ready projects and mentors others along the way.',
  softSkills: ['Communication & Collaboration', 'Adaptability', 'Time Management', 'Ownership & Accountability'],

  experience: [
    {
      company: 'CareGene AI',
      role: 'Software Engineer',
      period: 'Feb 2026 to present',
      note: 'Software Engineer since May 2026. Joined as an intern in February.',
      // Only role and languages here. Never describe how CareGene's systems are built.
      points: ['iOS work in Swift on the CareGene Health app', 'Backend work in Java and Spring Boot'],
      link: { label: 'CareGene Health on the App Store', href: 'https://apps.apple.com/us/app/caregene-health/id6759856949' },
    },
    {
      company: 'Sriyog Consulting',
      role: 'Next.js Intern',
      period: 'May 2025 to Sep 2025',
      points: [
        'Developed and maintained a full-stack marketing website in Next.js and integrated RESTful APIs with efficient data fetching and state management.',
        'Mentored junior interns on Next.js best practices, SSR/SSG concepts, and Git workflow standards.',
      ],
    },
    {
      company: 'Crystal Aims Academy',
      role: 'Web Development Instructor',
      period: 'Jun 2024 to Aug 2024',
      points: [
        'Delivered a 2-month web development course (HTML, CSS, JavaScript), designing the curriculum and mentoring students through code reviews.',
        'Guided students through real-world frontend projects with one-on-one mentoring and code reviews.',
      ],
    },
  ],

  work: [
    {
      title: 'Candeo Himalaya Treks',
      context: 'Client project',
      date: 'September 2025',
      tech: ['Next.js', 'Payload CMS', 'PostgreSQL'],
      points: [
        'Built a full-stack trekking website with Next.js and Payload CMS, managing treks, destinations, blogs, and inquiries.',
        'Created interactive pages with itinerary sections, altitude charts, galleries, and inquiry flows to improve user engagement.',
        'Deployed and maintained the production website, supporting content updates and stable performance.',
      ],
      link: { label: 'Visit the site', href: 'https://www.candeohimalayatreks.com' },
    },
    {
      // No link: shramsansar.com returned 404 on 23 Dec 2026. Do not call it live.
      title: 'Shramsansar',
      context: 'Built at Sriyog Consulting',
      date: 'September 2025',
      tech: ['Next.js', 'MongoDB'],
      points: [
        'Marketplace that connects people with local tradespeople',
        'Search by location and profession, professional profiles and callback requests',
      ],
    },
  ],

  // `points` are for the PDF, from Gaurav's own earlier resume
  codeProjects: [
    {
      title: 'Digital Mental Health Platform',
      date: 'February 2026',
      tech: ['Next.js', 'Django', 'PostgreSQL'],
      summary: 'Dashboards for patients, therapists and admins, with therapist matching based on patient assessments.',
      points: [
        'Built a full-stack mental health platform with role-based dashboards for patients, therapists, and admins.',
        'Developed a therapist-matching system that generated personalized recommendations from patient assessment data.',
        'Implemented secure authentication, payment processing, and automated email notifications to support end-to-end consultation workflows.',
      ],
      link: { label: 'Code on GitHub', href: 'https://github.com/gauravthapamagar/Mental-Health-Support-System' },
    },
    {
      title: 'JobMania Job Portal',
      date: 'November 2025',
      tech: ['React', 'Django', 'PostgreSQL'],
      summary: 'Job seekers browse and track applications. Employers post vacancies and manage candidates.',
      points: [
        'Built a full-stack job portal allowing job seekers to create profiles, browse openings, apply for jobs, and track their applications.',
        'Developed employer features to post vacancies, review candidate submissions, and manage applications via an admin dashboard.',
        'Implemented secure data handling, authentication, and role-based access to protect user and employer information.',
      ],
      link: { label: 'Code on GitHub', href: 'https://github.com/gauravthapamagar/JobMania-JobPortal' },
    },
  ],

  skills: [
    { group: 'Languages', items: ['Java', 'Swift', 'Python', 'JavaScript (ES6+)', 'TypeScript', 'HTML5', 'CSS3'] },
    {
      group: 'Backend Development',
      items: ['Spring Boot', 'Node.js', 'Express.js', 'Django', 'REST API', 'Microservices Architecture', 'gRPC', 'Protocol Buffers', 'Apache Kafka', 'Payload CMS'],
    },
    { group: 'Databases', items: ['PostgreSQL', 'TimescaleDB', 'MongoDB'] },
    { group: 'DevOps & Tools', items: ['Docker', 'Kubernetes', 'CI/CD Pipelines', 'Git', 'Postman'] },
    { group: 'Frontend Development', items: ['React.js', 'Next.js', 'Tailwind CSS'] },
  ],

  education: {
    degree: 'Bachelor of Software Engineering',
    school: 'Nepal College of Information Technology',
    period: '2022 to 2026',
  },
}
