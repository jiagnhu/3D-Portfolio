import {
    PORTFOLIO_CONTACT,
    PORTFOLIO_META,
    PORTFOLIO_PROFILE,
    PORTFOLIO_PROJECTS,
    PORTFOLIO_SKILLS
} from './src/config/portfolioContent.js';

export const shouldTransformSeoHtml = (html) => html.includes('id="root"');

const escapeHtml = (value = '') => String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');

const allSkills = Object.values(PORTFOLIO_SKILLS).flat();

const buildJsonLd = () => ({
    '@context': 'https://schema.org',
    '@graph': [
        {
            '@type': 'Person',
            '@id': '#person',
            name: PORTFOLIO_PROFILE.name,
            alternateName: [PORTFOLIO_PROFILE.nameZh, PORTFOLIO_PROFILE.brand],
            jobTitle: PORTFOLIO_PROFILE.title,
            description: PORTFOLIO_PROFILE.bio,
            url: PORTFOLIO_PROFILE.website,
            email: PORTFOLIO_CONTACT.email,
            homeLocation: {
                '@type': 'Place',
                name: PORTFOLIO_PROFILE.location
            },
            knowsAbout: allSkills,
            sameAs: PORTFOLIO_CONTACT.links.map((link) => link.url)
        },
        {
            '@type': 'ProfilePage',
            '@id': '#profile-page',
            name: PORTFOLIO_META.defaultTitle,
            description: PORTFOLIO_META.defaultDescription,
            mainEntity: { '@id': '#person' }
        },
        {
            '@type': 'ItemList',
            '@id': '#projects',
            name: `Selected projects by ${PORTFOLIO_PROFILE.name}`,
            numberOfItems: PORTFOLIO_PROJECTS.length,
            itemListElement: PORTFOLIO_PROJECTS.map((project, index) => ({
                '@type': 'ListItem',
                position: index + 1,
                item: {
                    '@type': 'SoftwareApplication',
                    name: project.title,
                    description: project.description,
                    url: project.url || undefined,
                    applicationCategory: 'BusinessApplication',
                    keywords: project.technologies.join(', '),
                    creator: { '@id': '#person' }
                }
            }))
        }
    ]
});

const buildSeoHtml = () => {
    const projectItems = PORTFOLIO_PROJECTS.map((project) => `
        <li>
          <h3>${escapeHtml(project.title)}</h3>
          <p>${escapeHtml(project.summary)}</p>
          ${project.url ? `<a href="${escapeHtml(project.url)}" rel="noopener noreferrer">View project</a>` : '<span>Public link pending</span>'}
        </li>`).join('');

    return `
  <div id="seo-content" class="sr-only-seo">
    <header>
      <h1>${escapeHtml(PORTFOLIO_PROFILE.name)} (${escapeHtml(PORTFOLIO_PROFILE.nameZh)}) — ${escapeHtml(PORTFOLIO_PROFILE.title)}</h1>
      <p>${escapeHtml(PORTFOLIO_PROFILE.shortBio)}</p>
    </header>
    <main>
      <section id="about">
        <h2>About</h2>
        <p>${escapeHtml(PORTFOLIO_PROFILE.bio)}</p>
      </section>
      <section id="projects">
        <h2>Selected projects</h2>
        <ul>${projectItems}
        </ul>
      </section>
      <section id="contact">
        <h2>Contact</h2>
        <a href="mailto:${escapeHtml(PORTFOLIO_CONTACT.email)}">Email</a>
        <ul>${PORTFOLIO_CONTACT.links.map((link) => `
          <li><a href="${escapeHtml(link.url)}" rel="noopener noreferrer">${escapeHtml(link.label)}</a></li>`).join('')}
        </ul>
      </section>
    </main>
  </div>`;
};

const buildLlmsTxt = () => {
    const projects = PORTFOLIO_PROJECTS.map((project) => {
        const link = project.url || 'Public link pending';
        return `- **${project.title}** — ${project.summary}\n  - Link: ${link}\n  - Role: ${project.responsibility}\n  - Technologies: ${project.technologies.join(', ')}`;
    }).join('\n');

    return `# ${PORTFOLIO_META.defaultTitle}
> ${PORTFOLIO_META.defaultDescription}

## Biography
${PORTFOLIO_PROFILE.bio}

## Availability
${PORTFOLIO_PROFILE.availability}

## Selected Projects
${projects}

## Contact and Public Profiles
- Website: ${PORTFOLIO_PROFILE.website}
- Email: ${PORTFOLIO_CONTACT.email}
${PORTFOLIO_CONTACT.links.map((link) => `- ${link.label}: ${link.url}`).join('\n')}

## Content Status
- Studio currently presents four original engineering notes.
- Award descriptions are confirmed; exact dates and issuing institutions remain to be added.
- Project screenshots currently use original generated portfolio artwork until approved product screenshots are available.
`;
};

export function generateSeoHtml() {
    const llmsContent = buildLlmsTxt();

    return {
        name: 'portfolio-content-seo-plugin',

        configureServer(server) {
            server.middlewares.use((req, res, next) => {
                if (req.url !== '/llms.txt') {
                    next();
                    return;
                }

                res.setHeader('Content-Type', 'text/plain; charset=utf-8');
                res.end(llmsContent);
            });
        },

        transformIndexHtml(html) {
            if (!shouldTransformSeoHtml(html)) return html;

            const jsonLdScript = `
  <script type="application/ld+json" data-portfolio-json-ld>
${JSON.stringify(buildJsonLd(), null, 2)}
  </script>`;

            let transformedHtml = html
                .replace(/<title>[\s\S]*?<\/title>/, `<title>${escapeHtml(PORTFOLIO_META.defaultTitle)}</title>`)
                .replace(
                    /<meta name="description" content="[^"]*"\s*\/?>/i,
                    `<meta name="description" content="${escapeHtml(PORTFOLIO_META.defaultDescription)}" />`
                )
                .replace(
                    /<div id="seo-content" class="sr-only-seo">[\s\S]*?<\/div>/,
                    buildSeoHtml()
                );

            if (!transformedHtml.includes('data-portfolio-json-ld')) {
                transformedHtml = transformedHtml.replace('</head>', `${jsonLdScript}\n</head>`);
            }

            return transformedHtml;
        },

        generateBundle() {
            this.emitFile({
                type: 'asset',
                fileName: 'llms.txt',
                source: llmsContent
            });
        }
    };
}
