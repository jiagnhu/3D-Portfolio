export const CONTENT_PENDING_LABEL = 'TO BE ADDED';

export const PORTFOLIO_PROFILE = Object.freeze({
    name: 'YiKai Tang',
    nameZh: '唐亿开',
    brand: 'JH',
    title: 'Senior Full-Stack Product Engineer',
    alternateTitle: 'Senior Full-Stack Developer',
    tagline: 'From complex product ideas to production-ready software.',
    shortBio: 'Senior full-stack product engineer with nearly 10 years of experience building production-ready MVPs, SaaS products, EdTech platforms, and AI workflows.',
    bio: 'I am YiKai Tang, a senior full-stack product engineer based in Shenzhen, China. I have nearly 10 years of software development experience, including around six years in EdTech and K12 SaaS. I work across product discovery, architecture, frontend, backend APIs, databases, permissions, administration tools, third-party integrations, deployment, and launch support. My approach is outcome-driven: understand the real product problem first, then choose the technology and delivery path that helps a startup or small team launch and keep iterating.',
    location: 'Shenzhen, China',
    timezone: 'Asia/Shanghai (UTC+8)',
    experienceYears: 'Nearly 10 years',
    edtechExperienceYears: 'Around 6 years',
    availability: 'Open to remote projects, long-term collaboration, and iterative product development · approximately 30 hours/week',
    website: 'https://portfolio.tangyikai.top',
    trainBrand: 'JH',
    trainServiceName: 'TERMINAL EXPRESS'
});

export const PORTFOLIO_EDUCATION = Object.freeze([
    Object.freeze({
        school: 'Jishou University',
        schoolZh: '吉首大学',
        degree: 'Bachelor of Computer Applications',
        period: '2014–2018'
    })
]);

export const PORTFOLIO_EXPERIENCE = Object.freeze([
    Object.freeze({
        id: 'shenzhen-yunqing-product-engineering',
        company: 'Shenzhen YunQing Technology Co., Ltd.',
        role: 'Web Front-End Engineer',
        period: '2019.10–2025.09',
        description: 'Delivered SaaS platforms, Vue 3 web applications, WeChat mini programs, and Node.js APIs for education, logistics, and marketing products.',
        image: '/textures/about/experience/product-engineering-journey.webp',
        detailTitle: 'Product Engineering Across SaaS, Web & Mini Programs',
        detailSummary: 'This chapter represents long-running product delivery across education, logistics, and marketing systems. The work extends beyond interface implementation: it includes translating business workflows into maintainable applications, supporting API capabilities, coordinating with product and backend teammates, and helping releases move from requirements toward production.',
        highlights: Object.freeze([
            'Built and maintained Vue 3 web applications and SaaS interfaces around real operational workflows.',
            'Delivered WeChat mini-program experiences and contributed to Node.js API capabilities when products required end-to-end support.',
            'Collaborated with product, design, and backend teammates to clarify requirements, review implementation decisions, and support releases.',
            'Balanced reusable frontend architecture with the practical constraints of live business systems and continuous iteration.'
        ]),
        technologies: Object.freeze(['Vue 3', 'TypeScript / JavaScript', 'WeChat Mini Programs', 'Node.js', 'SaaS Delivery'])
    }),
    Object.freeze({
        id: 'tangchao-front-end-development',
        company: 'TangChao Digital Solutions',
        role: 'Front-End Development',
        period: '2017.01–2019.01',
        description: 'Worked with and led a small front-end team of approximately 3–5 people, covering architecture, delivery, code review, and client communication.'
    }),
    Object.freeze({
        id: 'school365-smart-campus',
        company: 'School365 Smart Campus SaaS',
        role: 'Core Front-End Engineer',
        period: 'Approximately 6 years',
        description: 'Contributed as part of a team to administration, admissions, live streaming, school transport, access control, dormitory, and family-school communication systems used by more than 20 schools.',
        collaboration: true,
        image: '/textures/about/experience/school365-smart-campus.webp',
        detailTitle: 'Six Years Building Practical Smart-Campus Systems',
        detailSummary: 'School365 was a sustained team effort rather than an independent project. As a core front-end engineer, I contributed to a connected smart-campus product used by more than twenty schools, helping turn complex daily school operations into dependable administration, H5, and WeChat mini-program experiences.',
        highlights: Object.freeze([
            'Contributed to PC administration, H5, and WeChat mini-program experiences within a shared SaaS platform.',
            'Worked across admissions, live streaming, school transport, access control, dormitory, after-school courses, and family-school communication modules.',
            'Helped maintain consistent interaction patterns while the platform expanded across different school roles and operational workflows.',
            'Supported a production platform adopted by more than twenty schools as part of a long-running multidisciplinary team.'
        ]),
        technologies: Object.freeze(['Vue Ecosystem', 'H5', 'WeChat Mini Programs', 'SaaS Administration', 'Role-Based Workflows']),
        note: 'Team contribution; this work is not presented as an independently delivered product.'
    })
]);

export const PORTFOLIO_SKILLS = Object.freeze({
    frontend: Object.freeze(['React', 'Next.js', 'Vue 3', 'Nuxt', 'TypeScript', 'JavaScript', 'Tailwind CSS']),
    backend: Object.freeze(['Node.js', 'NestJS', 'Express', 'Java / Spring Boot', 'PHP API']),
    data: Object.freeze(['PostgreSQL', 'MySQL', 'Supabase', 'Prisma', 'Redis', 'BullMQ']),
    mobile: Object.freeze(['Flutter / Dart', 'UniApp', 'WeChat Mini Programs']),
    ai: Object.freeze(['OpenAI-compatible APIs', 'AI workflows', 'Structured output', 'TTS', 'Document generation']),
    delivery: Object.freeze(['Docker', 'Nginx', 'PM2', 'Vercel', 'GitHub'])
});

export const PORTFOLIO_PROJECTS = Object.freeze([
    Object.freeze({
        id: 'raneen-village',
        title: 'RANEEN VILLAGE',
        summary: 'A bilingual, multi-role EdTech SaaS platform for children learning Arabic and English.',
        description: 'A student, parent, teacher, administrator, and marketing platform with course packages, learning progress, reports, Arabic and English localization, and RTL/LTR layouts. Delivered as an independent senior full-stack engineer from requirements and architecture through deployment and launch support.',
        responsibility: 'Independent senior full-stack engineer',
        result: 'Core product delivered and launched in approximately 5–6 weeks.',
        technologies: Object.freeze(['NestJS', 'TypeScript', 'MySQL', 'Prisma', 'Docker']),
        url: 'https://raneenvillage.com/',
        repository: null,
        front: '/textures/gallery/projects/raneen-village.webp',
        painted: '/textures/gallery/projects/raneen-village-painted.webp',
        techStack: Object.freeze([
            '/textures/gallery/jslogo.webp',
            '/textures/gallery/htmllogo.webp',
            '/textures/gallery/csslogo.webp'
        ]),
        assetStatus: 'Generated concept cover in use; product screenshots pending.'
    }),
    Object.freeze({
        id: 'clever-panda',
        title: 'CLEVER PANDA',
        summary: 'A mobile-first bilingual interactive reading and vocabulary pronunciation MVP for children.',
        description: 'A configurable reading product with books and chapters, tap-to-pronounce vocabulary, resilient audio playback, reading progress, learning-event tracking, operational data, and SQL reports.',
        responsibility: 'Requirements, frontend experience, backend API, database, deployment, and maintenance',
        result: 'Usable MVP delivered in approximately 3–4 weeks with ongoing support.',
        technologies: Object.freeze(['Vue 3', 'PHP API', 'MySQL', 'SQL Views']),
        url: 'https://mvp.cleverpandabookclub.com/',
        repository: null,
        front: '/textures/gallery/projects/clever-panda.webp',
        painted: '/textures/gallery/projects/clever-panda-painted.webp',
        techStack: Object.freeze([
            '/textures/gallery/jslogo.webp',
            '/textures/gallery/phplogo.webp',
            '/textures/gallery/csslogo.webp'
        ]),
        linkStatus: 'Public MVP available.',
        assetStatus: 'Generated concept cover in use; client-approved screenshots pending.'
    }),
    Object.freeze({
        id: 'paperflow',
        title: 'PAPERFLOW',
        summary: 'An academic writing SaaS combining literature discovery, staged AI writing, editing, and export.',
        description: 'An independent product built around staged AI writing workflows, Crossref and OpenAlex literature data, a Tiptap editor, Word and Markdown export, credit orders, administration tools, and asynchronous jobs.',
        responsibility: 'Product design, architecture, full-stack development, deployment, and testing',
        result: 'A usable MVP delivered and launched in approximately 2–3 weeks. Payment integration is implemented but not publicly enabled.',
        technologies: Object.freeze(['NestJS', 'TypeScript', 'MySQL', 'Redis', 'BullMQ', 'Tiptap', 'Docker']),
        url: 'https://paperflow.tangyikai.top/login?redirect=/',
        repository: null,
        front: '/textures/gallery/projects/paperflow.webp',
        painted: '/textures/gallery/projects/paperflow-painted.webp',
        techStack: Object.freeze([
            '/textures/gallery/jslogo.webp',
            '/textures/gallery/htmllogo.webp',
            '/textures/gallery/csslogo.webp'
        ]),
        assetStatus: 'Generated concept cover in use; product screenshots pending.'
    }),
    Object.freeze({
        id: 'bookfooked',
        title: 'BOOKFOOKED / BOOKMARKS V2',
        summary: 'An operational business platform with memberships, points, payments, campaigns, and administration.',
        description: 'A startup product covering the customer application, administration system, Node.js API, VIP membership, a points ledger, notifications, campaigns, payment confirmation, file storage, and independent day-to-day operations.',
        responsibility: 'Product structure, database, frontend, backend, deployment, and public launch',
        result: 'Delivered from initial idea to public launch in approximately 5–6 weeks.',
        technologies: Object.freeze(['Node.js', 'Express', 'MySQL', 'Prisma', 'Worker', 'Docker', 'PM2', 'Aliyun OSS', 'WeChat Pay']),
        url: 'https://bookfooked.com/',
        repository: null,
        front: '/textures/gallery/projects/bookfooked.webp',
        painted: '/textures/gallery/projects/bookfooked-painted.webp',
        techStack: Object.freeze([
            '/textures/gallery/jslogo.webp',
            '/textures/gallery/htmllogo.webp',
            '/textures/gallery/csslogo.webp'
        ]),
        assetStatus: 'Generated concept cover in use; product screenshots pending.'
    })
]);

export const PORTFOLIO_STUDIO_ITEMS = Object.freeze([
    Object.freeze({
        id: 'paperflow-ai-workflow',
        title: 'PAPERFLOW AI WRITING WORKFLOW',
        platform: 'engineering',
        device: 'monitor',
        date: '2026-08-05',
        description: 'PaperFlow turns academic writing into a staged product workflow. Crossref and OpenAlex provide discoverable literature, selected references feed structured AI generation, Tiptap keeps the result editable, and Word or Markdown export completes delivery. Redis, BullMQ, and workers isolate generation and export jobs from the main API so progress, retries, and failures remain observable.',
        url: null,
        frontTexture: '/textures/studio/notes/paperflow-ai-workflow.webp',
        paintedFrontTexture: '/textures/studio/notes/paperflow-ai-workflow-painted.webp'
    }),
    Object.freeze({
        id: 'multi-role-edtech-architecture',
        title: 'MULTI-ROLE EDTECH SAAS ARCHITECTURE',
        platform: 'engineering',
        device: 'monitor',
        date: '2026-08-05',
        description: 'A multi-portal EdTech product must serve students, parents, teachers, administrators, and marketing teams without duplicating the platform. Shared identity and role-based permissions connect learning progress, content management, reporting, and operations, while the interface supports both Arabic RTL and English LTR layouts. The architecture shown here is abstract and contains no customer, student, or operational data.',
        url: null,
        frontTexture: '/textures/studio/notes/multi-role-edtech-architecture.webp',
        paintedFrontTexture: '/textures/studio/notes/multi-role-edtech-architecture-painted.webp'
    }),
    Object.freeze({
        id: 'mvp-delivery-method',
        title: 'THE 2–6 WEEK MVP DELIVERY METHOD',
        platform: 'engineering',
        device: 'monitor',
        date: '2026-08-05',
        description: 'A focused MVP starts by identifying the smallest complete user journey, not by compressing every requested feature into the first release. Requirements are clarified, nonessential scope moves to a visible backlog, architecture is kept proportional to current risk, and development proceeds in testable stages. Early deployment and real feedback then guide the next iteration instead of assumptions.',
        url: null,
        frontTexture: '/textures/studio/notes/mvp-delivery-method.webp',
        paintedFrontTexture: '/textures/studio/notes/mvp-delivery-method-painted.webp'
    }),
    Object.freeze({
        id: 'reliable-background-jobs',
        title: 'RELIABLE BACKGROUND JOB SYSTEMS',
        platform: 'engineering',
        device: 'monitor',
        date: '2026-08-05',
        description: 'Long-running AI generation, document export, and batch processing should not block the main API. NestJS accepts and validates requests, Redis and BullMQ persist job state, and independent workers execute tasks while reporting progress. Controlled retries, failure records, and recovery paths make jobs traceable and allow worker capacity to scale without slowing normal product interactions.',
        url: null,
        frontTexture: '/textures/studio/notes/reliable-background-jobs.webp',
        paintedFrontTexture: '/textures/studio/notes/reliable-background-jobs-painted.webp'
    })
]);
export const PORTFOLIO_AWARDS = Object.freeze([
    Object.freeze({
        id: 'paper-spinning-top-invention',
        category: 'innovation',
        label: 'Paper Spinning Top Invention & Creativity Award',
        period: 'High School',
        result: 'Invention & Creativity Award',
        date: null,
        description: 'Recognized for designing and refining a paper spinning-top concept that turned an everyday material into a stable rotating structure. The achievement reflects hands-on experimentation, structural thinking, and a willingness to improve an idea through repeated testing.',
        image: '/textures/about/achievements/paper-spinning-top-record.svg',
        url: null
    }),
    Object.freeze({
        id: 'high-school-basketball-first-prize',
        category: 'basketball',
        label: 'Basketball Team Competition · First Prize',
        period: 'High School',
        result: 'Team First Prize',
        date: null,
        description: 'Earned first prize as part of a high-school basketball team. The result represents coordinated teamwork, clear communication, role awareness, and the persistence required to perform reliably with teammates under competitive pressure.',
        image: '/textures/about/achievements/basketball-team-record.svg',
        url: null
    }),
    Object.freeze({
        id: 'university-badminton-mixed-doubles-first-prize',
        category: 'badminton',
        label: 'Badminton Mixed Doubles · First Prize',
        period: 'University',
        result: 'Mixed Doubles First Prize',
        date: null,
        description: 'Won first prize in a university mixed-doubles badminton competition. The achievement reflects partner coordination, tactical decision-making, consistent training, and the trust needed to adapt together throughout a competitive match.',
        image: '/textures/about/achievements/badminton-mixed-doubles-record.svg',
        url: null
    })
]);

export const PORTFOLIO_CONTACT = Object.freeze({
    email: 'tyk954903159@gmail.com',
    emailComposeUrl: 'https://mail.google.com/mail/?view=cm&fs=1&to=tyk954903159%40gmail.com',
    github: 'https://github.com/jiagnhu',
    linkedin: 'https://www.linkedin.com/in/%E4%BA%BF%E5%BC%80-%E5%94%90-8b079b226/',
    upwork: 'https://www.upwork.com/freelancers/~0146027b6450268d97?mp_source=share',
    facebook: null,
    instagram: null,
    tiktok: null,
    links: Object.freeze([
        Object.freeze({
            id: 'github',
            label: 'GITHUB',
            url: 'https://github.com/jiagnhu'
        }),
        Object.freeze({
            id: 'linkedin',
            label: 'LINKEDIN',
            url: 'https://www.linkedin.com/in/%E4%BA%BF%E5%BC%80-%E5%94%90-8b079b226/'
        }),
        Object.freeze({
            id: 'upwork',
            label: 'UPWORK',
            url: 'https://www.upwork.com/freelancers/~0146027b6450268d97?mp_source=share'
        })
    ])
});

export const PORTFOLIO_META = Object.freeze({
    siteUrl: 'https://portfolio.tangyikai.top',
    defaultTitle: 'YiKai Tang — Senior Full-Stack Product Engineer',
    defaultDescription: PORTFOLIO_PROFILE.shortBio,
    pages: Object.freeze({
        about: Object.freeze({
            title: 'About YiKai Tang — Senior Full-Stack Product Engineer',
            description: 'Nearly 10 years of product engineering experience across EdTech, SaaS, AI workflows, and complex business systems.'
        }),
        gallery: Object.freeze({
            title: 'Selected Projects — YiKai Tang',
            description: 'Selected EdTech, SaaS, AI writing, membership, and operational platform case studies by YiKai Tang.'
        }),
        studio: Object.freeze({
            title: 'Studio — YiKai Tang',
            description: 'Articles and videos will be added after their public ownership and publishing details are confirmed.'
        }),
        contact: Object.freeze({
            title: 'Contact — YiKai Tang',
            description: 'Contact YiKai Tang by email, Upwork, LinkedIn, or GitHub for remote product engineering and long-term collaboration.'
        })
    })
});
