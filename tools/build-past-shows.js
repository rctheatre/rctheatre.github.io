const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const shows = JSON.parse(fs.readFileSync(path.join(root, 'productions/past-shows.json'), 'utf8'));
if (!Array.isArray(shows)) throw Error('Past shows must be a list.');
const escape = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
for (const [index, show] of shows.entries()) {
  if (!Number.isInteger(show.year) || show.year < 1900 || show.year > 9999 || typeof show.title !== 'string' || !show.title.trim() || typeof show.poster !== 'string' || !/^images\/(?!.*(?:^|\/)\.\.(?:\/|$))[^\\]+\.(?:png|jpe?g|webp|avif)$/i.test(show.poster) || !fs.existsSync(path.join(root, show.poster))) throw Error(`Check the year, title and existing image path for past show ${index + 1}.`);
}
const cards = shows.map(show => `            <figure class="archive-card"><div class="archive-poster"><img src="../${escape(show.poster)}" alt="Poster for ${escape(show.title)}" loading="lazy" decoding="async"></div><figcaption><span>${show.year}</span><h3>${escape(show.title)}</h3></figcaption></figure>`).join('\n');
const filename = path.join(root, 'links/previous-shows.html');
const html = fs.readFileSync(filename, 'utf8');
const markers = /<!-- past-shows:start -->[\s\S]*?<!-- past-shows:end -->/;
if (!markers.test(html)) throw Error('Missing past-show markers in links/previous-shows.html.');
fs.writeFileSync(filename, html.replace(markers, `<!-- past-shows:start -->\n${cards}\n            <!-- past-shows:end -->`));
console.log(`Built ${shows.length} past shows.`);
