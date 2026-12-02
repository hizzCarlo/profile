// Edit this file to update the whole site.
// Every project gets its own page at /projects/<slug>.
// Optional project fields: repo, live, role, highlights, story. Empty ones are hidden on the page.
export const profile = {
  name: 'John Carlo Hizola',
  given: 'John Carlo',
  family: 'Hizola',
  role: 'Software developer',
  school: 'BS Computer Science, Gordon College',
  location: 'Dinalupihan, Bataan, Philippines',
  email: 'hizolajohncarlo31@gmail.com',
  github: 'https://github.com/hizzCarlo',
  languages: 'English and Filipino',
  availability: 'I work independently, remotely or in an office, and I have worked with teams of different sizes.',
  pitch:
    "I'm a software developer and a fourth-year Computer Science student at Gordon College. I build web and mobile apps, mostly with Svelte and TypeScript, and I'm comfortable with databases and networks too.",
  projects: [
    {
      slug: 'isotes',
      name: 'iSotes',
      kind: 'Thesis',
      tagline: 'Group collaboration and free-rider detection platform',
      overview: [
        'Group projects often hide who did the work. iSotes gives student groups one place to collaborate, and flags members whose contribution looks unusually low.'
      ],
      highlights: [
        'Compares each member against their own teammates, so every group sets its own norm instead of sharing one fixed standard.',
        'Uses an Isolation Forest for groups of three or more, and a separate Z-score path for pairs.',
        'Custom authentication with two-factor codes, rate limiting, and email verification.'
      ],
      stack: ['SvelteKit', 'Svelte 5', 'TypeScript', 'Drizzle ORM', 'Supabase/PostgreSQL', 'Upstash Redis', 'Resend', 'Vercel'],
      chart: true,
      repo: '',
      private: true,
      live: '',
      role: ''
    },
    {
      slug: 'ai-chatbot-db-access',
      name: 'AI chatbot with database access',
      kind: 'AI tool',
      tagline: 'Final project: an AI chatbot that can reach a database',
      overview: ['A final-year project: an AI chatbot connected to a database, so it can work with stored data instead of only general knowledge.'],
      highlights: [],
      stack: [],
      repo: 'https://github.com/hizzCarlo/final-proj-aichatbot-db-access',
      live: '',
      role: ''
    },
    {
      slug: 'local-llm-keyword-app',
      name: 'Local LLM keyword dataset app',
      kind: 'AI tool',
      tagline: 'Runs locally with local storage',
      overview: ['A web application that runs locally and has access to local storage and a database. It takes keyword inputs and builds a segmented dataset, using DeepSeek as the AI model.'],
      highlights: [],
      stack: ['Svelte', 'TypeScript', 'DeepSeek'],
      repo: 'https://github.com/hizzCarlo/local-LLM-segmented-dataset-for-keyword-inputs',
      live: '',
      role: ''
    },
    {
      slug: 'local-chatbot',
      name: 'Local chatbot (IS project)',
      kind: 'AI tool',
      tagline: 'A chatbot that runs locally',
      overview: ['A chatbot built for an IS course project that runs locally.'],
      highlights: [],
      stack: [],
      repo: 'https://github.com/hizzCarlo/IS-project-local-chatbot',
      live: '',
      role: ''
    },
    {
      slug: 'e-library',
      name: 'E-Library',
      kind: 'Web app',
      tagline: 'A book of collected knowledge',
      overview: ['A digital library management system, built with Svelte, Drizzle ORM, and SQLite.'],
      highlights: [],
      stack: ['Svelte', 'Drizzle ORM', 'SQLite'],
      repo: '',
      live: '',
      role: ''
    },
    {
      slug: 'point-of-sale',
      name: 'Point-of-Sale System',
      kind: 'Web app',
      tagline: 'Svelte front end with a PHP server',
      overview: ['A point-of-sale system. The interface is built with Svelte and integrates with a server written in PHP.'],
      highlights: [],
      stack: ['Svelte', 'PHP'],
      repo: 'https://github.com/hizzCarlo/POS-Encryption',
      live: '',
      role: ''
    },
    {
      slug: 'p2p-chess',
      name: 'P2P Chess',
      kind: 'Web app',
      tagline: 'Web-based player-versus-player chess',
      overview: ['A web-based chess game where two players face each other. Built with Svelte and PHP, with Tailwind CSS for styling.'],
      highlights: [],
      stack: ['Svelte', 'PHP', 'Tailwind CSS'],
      repo: 'https://github.com/hizzCarlo/chess-p2p',
      live: '',
      role: ''
    },
    {
      slug: 'fitness-website',
      name: 'Fitness website',
      kind: 'Web app',
      tagline: 'Angular front end with a PHP back end',
      overview: ['A fitness website built with JavaScript, Angular, and PHP.'],
      highlights: [],
      stack: ['JavaScript', 'Angular', 'PHP'],
      repo: 'https://github.com/hizzCarlo/Fitness-web',
      live: '',
      role: ''
    },
    {
      slug: 'image-gallery',
      name: 'Image Gallery',
      kind: 'Web app',
      tagline: 'Store and edit images',
      overview: ['An image gallery for storing and editing images, built with HTML, TypeScript, SCSS, and PHP.'],
      highlights: [],
      stack: ['HTML', 'TypeScript', 'SCSS', 'PHP'],
      repo: 'https://github.com/hizzCarlo/Image-Gallery',
      live: '',
      role: ''
    },
    {
      slug: 'project-management-system',
      name: 'Project management system',
      kind: 'Web app',
      tagline: 'Plan and track project work',
      overview: ['A project management system.'],
      highlights: [],
      stack: [],
      repo: 'https://github.com/hizzCarlo/Project-management-System',
      live: '',
      role: ''
    },
    {
      slug: 'custom-programming-language',
      name: 'Custom programming language',
      kind: 'Language tooling',
      tagline: 'A modern language implemented in Python',
      overview: ['A modern programming language implemented in Python. It supports object-oriented programming, concurrency, memory management, and more.'],
      highlights: ['Object-oriented programming', 'Concurrency', 'Memory management'],
      stack: ['Python'],
      repo: 'https://github.com/hizzCarlo/Custom_programming_Language--FODER.toy-',
      live: '',
      role: ''
    },
    {
      slug: 'tic-tac-toe-encryption',
      name: 'Tic-tac-toe with data encryption',
      kind: 'Security',
      tagline: 'A small game built around encrypted data',
      overview: ['A tic-tac-toe game built around data encryption.'],
      highlights: [],
      stack: [],
      repo: 'https://github.com/hizzCarlo/tic-tac-toe-data-encryption',
      live: '',
      role: ''
    },
    {
      slug: '3d-shape-rendering',
      name: '3D shape rendering',
      kind: 'Graphics',
      tagline: 'Rendering 3D shapes from code',
      overview: ['A project that renders 3D shapes.'],
      highlights: [],
      stack: [],
      repo: 'https://github.com/hizzCarlo/3D-Shape-Rendering',
      live: '',
      role: ''
    },
    {
      slug: '3d-letter-rendering',
      name: '3D letter rendering',
      kind: 'Graphics',
      tagline: 'The letters H, P, R, and T in 3D',
      overview: ['The letters H, P, R, and T rendered in 3D with Python.'],
      highlights: [],
      stack: ['Python'],
      repo: 'https://github.com/hizzCarlo/3D-Letter--Rendering',
      live: '',
      role: ''
    },
    {
      slug: '3d-vector-line-projection',
      name: '3D vector line projection',
      kind: 'Graphics',
      tagline: 'Projecting 3D vector lines onto a screen',
      overview: ['A project that projects 3D vector lines.'],
      highlights: [],
      stack: [],
      repo: 'https://github.com/hizzCarlo/3D-vector-line-projection',
      live: '',
      role: ''
    },
    {
      slug: 'turtle-graphics',
      name: 'Basic turtle graphics',
      kind: 'Graphics',
      tagline: 'Drawing with turtle-style commands',
      overview: ['A basic turtle graphics project.'],
      highlights: [],
      stack: [],
      repo: 'https://github.com/hizzCarlo/basic-turtle-graphic',
      live: '',
      role: ''
    },
    {
      slug: 'advanced-calculator',
      name: 'Advanced calculator',
      kind: 'Tool',
      tagline: 'Beyond the basic operations',
      overview: ['An advanced calculator.'],
      highlights: [],
      stack: [],
      repo: 'https://github.com/hizzCarlo/Advance-Calculator',
      live: '',
      role: ''
    },
    {
      slug: 'basic-calculator',
      name: 'Basic calculator',
      kind: 'Tool',
      tagline: 'The four basic operations',
      overview: ['A basic calculator.'],
      highlights: [],
      stack: [],
      repo: 'https://github.com/hizzCarlo/Basic-Calculator',
      live: '',
      role: ''
    }
  ],
  skills: [
    ['Languages', 'Python, JavaScript, TypeScript, C, PHP, SQL, HTML/CSS'],
    ['Frameworks', 'Svelte, SvelteKit, Angular, React, Flask'],
    ['Data and infrastructure', 'PostgreSQL, SQLite, Drizzle ORM, Supabase, Vercel, Database design and optimization'],
    ['Networks and systems', 'Network setup and troubleshooting, Computer and peripheral troubleshooting'],
    ['Design and media', 'Figma, Adobe tools, Animation, Video editing, Graphic design, Web design, Microsoft Office'],
    ['AI', 'Large language models, Machine learning']
  ],
  training: [
    { title: 'CCNAv7: Introduction to Networks', by: 'Cisco Networking Academy', when: 'June 2024' },
    { title: 'Programming for Intermediate Users Using Python', by: 'Department of Information and Communications Technology', when: 'August 2024' },
    { title: 'Learn Basic Statistics with Python', by: 'Department of Information and Communications Technology', when: 'August 2024' },
    { title: 'Build Python Web Apps with Flask', by: 'Department of Information and Communications Technology', when: 'September 2024' },
    { title: 'Visualize Data with Python', by: 'Department of Information and Communications Technology', when: 'September 2024' },
    { title: 'Analyze Data with Python', by: 'Department of Information and Communications Technology', when: 'September 2024' },
    { title: 'Introduction to Cybersecurity', by: 'Cisco Networking Academy', when: 'October 2024' }
  ],
  education: [
    { school: 'Gordon College, Olongapo City', detail: 'Bachelor of Science in Computer Science', years: '2022 to present' },
    {
      school: 'Mondriaan Aura College, SBFZ',
      detail: 'Information and Communication Technology. Best Thesis Presenter, Best Practical Research.',
      years: '2020 to 2022'
    }
  ]
};
