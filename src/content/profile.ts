// Every personal fact and line of copy, used by the resume page and the game.
// Confirmed by Gaurav on 23 Dec 2026. Do not add a fact he has not confirmed.

const email = 'gauravthapa926@gmail.com'

const mailto = (subject: string, lines: string[]) =>
  `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(lines.join('\r\n\r\n'))}`

export const profile = {
  name: 'Gaurav Thapa',
  role: 'Software Engineer',
  pageTitle: 'Gaurav Thapa | Software Engineer',

  // Approved wording, use it word for word
  start: {
    title: 'The Climb',
    lead: 'Software engineer. I take ideas all the way to launch.',
    text: 'Play The Climb, or take the shortcut to my resume. No oxygen needed.',
    play: 'Start the climb',
    resume: 'View resume',
    contact: 'Contact',
    sceneAlt: 'A mountain trail at sunrise, climbing from a village past pines and a rope bridge to a summit strung with prayer flags.',
  },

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

  // The jokes are the approved ones from CLAUDE.md
  game: {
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
      ['Tap', 'Walk there'],
      ['Double-tap', 'Run there'],
      ['Jump', 'Jump'],
      ['The prompt', 'Use'],
      ['Map', 'Go straight to a stop'],
      ['Menu', 'Pause, or back to checkpoint'],
    ],
  },

  resumePage: {
    title: 'Gaurav Thapa | Resume',
    description: 'Work, experience, skills and contact for Gaurav Thapa, software engineer. Open to remote roles and client projects.',
    back: 'Back to The Climb',
    download: 'Download resume (PDF)',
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
    text: 'The mountain, the pictures and the trekker were made for this site. Everything below was made by other people. Thank you.',
    privacy: 'Privacy',
    privacyText: 'Vercel Web Analytics counts visits to this site without cookies. Your checkpoint and sound volumes are saved only in your own browser.',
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

  // Set to the file's public path once the new resume PDF exists
  resumePdf: null as string | null,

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
        'Built and maintained a full-stack marketing website in Next.js',
        'Turned detailed designs into responsive pages and connected them to REST APIs',
        'Mentored junior interns on Next.js and Git',
      ],
    },
    {
      company: 'Crystal Aims Academy',
      role: 'Web Development Instructor',
      period: 'Jun 2024 to Aug 2024',
      points: [
        'Taught a two-month course in HTML, CSS and JavaScript',
        'Designed the curriculum, and gave one-on-one mentoring and code reviews',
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
        'Trekking website that manages treks, destinations, blogs and enquiries',
        'Altitude charts, galleries, itineraries and enquiry forms',
        'Deployed and maintained in production',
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

  codeProjects: [
    {
      title: 'Digital Mental Health Platform',
      date: 'February 2026',
      tech: ['Next.js', 'Django', 'PostgreSQL'],
      summary: 'Dashboards for patients, therapists and admins, with therapist matching based on patient assessments.',
      link: { label: 'Code on GitHub', href: 'https://github.com/gauravthapamagar/Mental-Health-Support-System' },
    },
    {
      title: 'JobMania Job Portal',
      date: 'November 2025',
      tech: ['React', 'Django', 'PostgreSQL'],
      summary: 'Job seekers browse and track applications. Employers post vacancies and manage candidates.',
      link: { label: 'Code on GitHub', href: 'https://github.com/gauravthapamagar/JobMania-JobPortal' },
    },
  ],

  skills: [
    { group: 'Languages', items: ['Java', 'Swift', 'Python', 'JavaScript (ES6+)', 'TypeScript', 'HTML5', 'CSS3'] },
    {
      group: 'Backend',
      items: ['Spring Boot', 'Node.js', 'Express.js', 'Django', 'REST API', 'Microservices Architecture', 'gRPC', 'Protocol Buffers', 'Apache Kafka', 'Payload CMS'],
    },
    { group: 'Frontend', items: ['React.js', 'Next.js', 'Tailwind CSS'] },
    { group: 'Databases', items: ['PostgreSQL', 'TimescaleDB', 'MongoDB'] },
    { group: 'DevOps and tools', items: ['Docker', 'Kubernetes', 'CI/CD Pipelines', 'Git', 'Postman'] },
  ],

  education: {
    degree: 'BE Software Engineering',
    school: 'Nepal College of Information Technology',
    period: '2022 to 2026',
  },
}
