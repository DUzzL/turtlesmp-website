// Writes the shared head, header, vote section, footer and scripts into every page.
// Run "node tools/layout.mjs" after changing this file, css/ or js/, then commit the result.
// "node tools/layout.mjs --check" only reports pages that are out of date.
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const SITE = 'https://web.turtle-smp.com/';
const DISCORD = 'https://discord.gg/xs5PDwnJxw';
const MAP = 'https://map.turtle-smp.com';

const PAGES = [
  { file: 'index.html', base: './', id: 'home' },
  { file: 'rules/index.html', base: '../', id: 'rules' },
  { file: 'wiki/index.html', base: '../', id: 'wiki' },
  { file: 'gallery/index.html', base: '../', id: 'gallery' },
  { file: 'stats/index.html', base: '../', id: 'stats' },
  { file: 'shops/index.html', base: '../', id: 'shops' },
  { file: 'donate/index.html', base: '../', id: 'donate' },
  // The 404 page is served for any path, so its links must be absolute.
  { file: '404.html', base: '/', id: '404' }
];

const NAV = [
  ['home', '', 'Home'],
  ['rules', 'rules/', 'Rules'],
  ['wiki', 'wiki/', 'Wiki'],
  ['gallery', 'gallery/', 'Gallery'],
  ['stats', 'stats/', 'Statistics'],
  ['shops', 'shops/', 'Shop District'],
  ['donate', 'donate/', 'Donate']
];

const VOTE = [
  ['https://findmcserver.com/server/turtlesmp', 'Find MC Server'],
  ['https://minecraft-server-list.com/server/510169/', 'Minecraft Server List'],
  ['https://minecraft-mp.com/server-s340890', 'Minecraft MP'],
  ['https://www.planetminecraft.com/server/xapros-smp-6644646/', 'Planet Minecraft']
];

const read = file => readFileSync(ROOT + file, 'utf8');
const external = (href, label, cls = '') =>
  `<a${cls && ` class="${cls}"`} href="${href}" target="_blank" rel="noopener">${label}<span class="visually-hidden"> (opens in a new tab)</span></a>`;

// Browsers cache css and js for hours, so the version changes whenever their content does.
// The data files are left out because js/data.js loads them with its own cache key.
const assets = ['css/styles.css', ...readdirSync(ROOT + 'js').filter(f => f.endsWith('.js') && !f.endsWith('-data.js')).sort().map(f => 'js/' + f)];
const version = createHash('sha256').update(assets.map(read).join('\n')).digest('hex').slice(0, 8);

const blocks = {
  head: ({ base }, { title, description, canonical }) => `
<link rel="icon" href="${base}img/logo.webp">
<meta property="og:site_name" content="Turtle SMP">
<meta property="og:type" content="website">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${description}">
<meta property="og:url" content="${canonical || SITE}">
<meta property="og:image" content="${SITE}img/og.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#0a2529">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,500;12..96,600&family=DM+Sans:wght@400;500;600;700&display=swap">
<link rel="stylesheet" href="${base}css/styles.css?v=${version}">
<script src="${base}js/theme.js?v=${version}"></script>
<noscript><link rel="stylesheet" href="${base}css/noscript.css"></noscript>`,

  header: ({ base, id }) => `
<header class="topbar">
  <div class="topbar-inner">
    <a class="brand" href="${base}"><img src="${base}img/logo.webp" alt="" width="42" height="42"><span>Turtle SMP<small>Vanilla survival</small></span></a>
    <button class="nav-toggle" id="nav-toggle" type="button" aria-label="Menu" aria-expanded="false" aria-controls="nav"><span></span><span></span></button>
    <nav class="nav" id="nav" aria-label="Main navigation">
${NAV.map(([key, path, label]) => `      <a class="nav-link${key === 'donate' ? ' nav-donate' : ''}" data-page="${key}" href="${base}${path}"${key === id ? ' aria-current="page"' : ''}>${label}</a>`).join('\n')}
      ${external(MAP, 'Bluemap', 'nav-link')}
      ${external(DISCORD, 'Join Discord', 'nav-link nav-join')}
    </nav>
    <div class="topbar-actions">
      <button class="theme-toggle" id="theme-toggle" type="button" aria-label="Toggle theme"></button>
      ${external(DISCORD, 'Join Discord', 'btn btn-primary')}
    </div>
  </div>
</header>`,

  vote: () => `
<section class="vote-section" aria-labelledby="vote-title">
  <h2 id="vote-title">Help us grow</h2>
  <p>Vote for Turtle SMP on your favourite server list. Voting is optional and has no in-game rewards.</p>
  <div class="vote-actions">
${VOTE.map(([href, label]) => '    ' + external(href, label)).join('\n')}
  </div>
</section>`,

  footer: ({ base }) => `
<footer class="footer">
  <div class="footer-inner">
    <p>Not affiliated with Mojang AB or Microsoft.</p>
    <nav class="footer-links" aria-label="Footer navigation">
${NAV.slice(1).map(([, path, label]) => `      <a href="${base}${path}">${label}</a>`).join('\n')}
      ${external(MAP, 'Bluemap')}
      ${external(DISCORD, 'Discord')}
    </nav>
  </div>
</footer>
<script src="${base}js/nav.js?v=${version}"></script>`
};

const check = process.argv.includes('--check');
let outdated = 0;

for (const page of PAGES) {
  const before = read(page.file);
  const meta = {
    title: before.match(/<title>(.*?)<\/title>/)?.[1],
    description: before.match(/<meta name="description" content="(.*?)">/)?.[1],
    canonical: before.match(/<link rel="canonical" href="(.*?)">/)?.[1]
  };
  if (!meta.title || !meta.description) throw new Error(`${page.file}: title or description is missing`);

  let after = before;
  for (const [name, build] of Object.entries(blocks)) {
    const marker = new RegExp(`<!-- layout:${name} -->[\\s\\S]*?<!-- /layout:${name} -->`);
    if (!marker.test(after)) {
      if (name === 'vote' && page.id === '404') continue;
      throw new Error(`${page.file}: marker layout:${name} is missing`);
    }
    after = after.replace(marker, () => `<!-- layout:${name} -->${build(page, meta)}\n<!-- /layout:${name} -->`);
  }
  after = after.replace(/<body[^>]*>/, `<body data-page="${page.id}">`);
  after = after.replace(/(src="[^"]*js\/[\w-]+\.js)(\?v=\w+)?"/g, `$1?v=${version}"`);

  if (after === before) continue;
  outdated++;
  if (check) console.log('out of date: ' + page.file);
  else { writeFileSync(ROOT + page.file, after); console.log('updated ' + page.file); }
}

if (!outdated) console.log('All pages are up to date.');
if (check && outdated) process.exit(1);
