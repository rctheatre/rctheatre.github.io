const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const shows = JSON.parse(fs.readFileSync(path.join(root, 'productions/shows.json'), 'utf8'));
if (!Array.isArray(shows)) throw Error('The productions file must contain a list.');
const escape = value => String(value || '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const seen = new Set();
for (const show of shows) {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(show.slug || '') || seen.has(show.slug)) throw Error('Each production needs a unique lowercase slug containing only letters, numbers, and hyphens.');
  seen.add(show.slug);
  if (!show.title || !show.dates || !/^images\/shows\/[a-zA-Z0-9._/-]+$/.test(show.poster || '') || show.poster.includes('..') || !fs.existsSync(path.join(root, show.poster))) throw Error(`Check the title, dates, and poster path for ${show.slug}.`);
  if (show.ticketUrl && !/^https:\/\//.test(show.ticketUrl)) throw Error(`Ticket link for ${show.slug} must begin with https://.`);
  if (!Array.isArray(show.cast) || show.cast.some(row => !row.name || !row.role)) throw Error(`Check cast names and roles for ${show.slug}.`);
}
const renderProductions = require('./render-productions');
const template = fs.readFileSync(path.join(__dirname, 'production-template.html'), 'utf8');
const listings = Object.fromEntries(['index.html', 'links/shows.html'].map(file => [file, fs.readFileSync(path.join(root, file), 'utf8')]));
const pages = renderProductions(shows, template, listings);
for (const [file, content] of Object.entries(pages)) fs.writeFileSync(path.join(root, file), content);
console.log(`Built ${shows.length} production(s).`);
