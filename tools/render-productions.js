(function (global) {
function renderProductions(shows, template, listings) {
const escape = value => String(value || '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// Descriptions use a small Markdown subset; escape text before adding safe markup.
const inline = text => {
  const tokens = /\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)|\*\*([^*\n]+)\*\*|\*([^*\n]+)\*/g;
  let result = '', last = 0, match;
  while ((match = tokens.exec(text))) {
    result += escape(text.slice(last, match.index));
    if (match[1]) result += `<a href="${escape(match[2])}">${escape(match[1])}</a>`;
    else if (match[3]) result += `<strong>${escape(match[3])}</strong>`;
    else result += `<em>${escape(match[4])}</em>`;
    last = tokens.lastIndex;
  }
  return result + escape(text.slice(last));
};
const renderBlock = block => {
  const lines = block.split('\n');
  if (lines.every(line => /^(?:  )*[-*] /.test(line)) && /^[-*] /.test(lines[0])) {
    let html = '<ul>', depth = 0;
    lines.forEach((line, index) => {
      const match = line.match(/^( *)(?:[-*]) (.*)$/);
      const nextDepth = Math.min(match[1].length / 2, depth + (index ? 1 : 0));
      if (index) {
        if (nextDepth > depth) html += '<ul>';
        else { html += '</li>'; while (depth > nextDepth) { html += '</ul></li>'; depth--; } }
      }
      depth = nextDepth;
      html += '<li>' + inline(match[2]);
    });
    html += '</li>';
    while (depth-- > 0) html += '</ul></li>';
    return html + '</ul>';
  }
  return `<p>${lines.map(inline).join('<br>')}</p>`;
};
const description = value => {
  const lines = String(value || '').replace(/\r\n?/g, '\n').split('\n');
  const blocks = []; let current = [], list = false;
  const flush = () => { if (current.length) blocks.push(renderBlock(current.join('\n'))); current = []; };
  for (const line of lines) {
    if (!line.trim()) { flush(); continue; }
    const isList = /^(?:  )*[-*] /.test(line);
    if (current.length && isList !== list) flush();
    list = isList; current.push(line);
  }
  flush(); return blocks.join('');
};
const pages = {};
for (const show of shows) {
  const e = escape;
  const ticket = show.ticketUrl ? `<a class="button button-gold production-ticket" href="${e(show.ticketUrl)}">Purchase tickets <span aria-hidden="true">↗</span></a>` : '';
  const cast = show.cast.length ? `<section class="container production-team" aria-labelledby="cast-heading"><p class="section-kicker"><span>Meet the cast</span><span class="kicker-rule" aria-hidden="true"></span></p><h2 id="cast-heading">The cast.</h2><dl class="production-team-grid">${show.cast.map(row => `<div><dt>${e(row.role)}</dt><dd>${e(row.name)}</dd></div>`).join('')}</dl></section>` : '';
  const venue = show.venue ? `<div><span class="eyebrow">Venue</span><p>${e(show.venue)}</p></div>` : '';
  const main = `<main id="main"><section class="container page-hero production-hero"><nav class="breadcrumbs" aria-label="Breadcrumb"><a href="../index.html">Home</a><span aria-hidden="true">/</span><a href="shows.html">Shows</a><span aria-hidden="true">/</span><span aria-current="page">${e(show.title)}</span></nav><p class="section-kicker"><span>${e(show.dates)}</span><span class="kicker-rule" aria-hidden="true"></span></p><h1 class="page-title production-title">${e(show.title)}</h1><p class="page-intro">${e(show.intro)}</p>${ticket}</section><section class="container production-show-layout"><figure class="production-poster"><img src="../${e(show.poster)}" alt="Poster for ${e(show.title)}" loading="eager"></figure><div class="production-show-copy"><p class="section-kicker"><span>About the show</span><span class="kicker-rule" aria-hidden="true"></span></p>${description(show.description)}<div class="production-facts"><div><span class="eyebrow">Dates</span><p>${e(show.dates)}</p></div>${venue}</div></div></section>${cast}</main>`;
  let page = template.replace(/<main id="main">[\s\S]*?<\/main>/, main).replace(/<title>.*?<\/title>/, `<title>${e(show.title)} | Rexburg Community Theatre</title>`).replace(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${e(show.intro)}">`);
  pages['links/' + show.slug + '.html'] = page;
}
for (const [file, prefix] of [['index.html', ''], ['links/shows.html', '../']]) {
  const cards = file === 'links/shows.html' ? shows.map(s => `          <article class="season-show"><a class="season-poster" href="${escape(s.slug)}.html"><img src="../${escape(s.poster)}" alt="Poster for ${escape(s.title)}" loading="lazy" decoding="async"></a><div class="season-show-copy"><p class="season-status">${escape(s.status || 'Coming soon')}</p><h3>${escape(s.title)}</h3><p class="season-dates">${escape(s.dates)}</p>${s.intro ? `<p class="season-intro">${escape(s.intro)}</p>` : ''}<div class="season-actions"><a class="button button-gold" href="${escape(s.slug)}.html">Explore the production <span aria-hidden="true">↗</span></a>${s.ticketUrl ? `<a class="text-link" href="${escape(s.ticketUrl)}">Purchase tickets <span aria-hidden="true">↗</span></a>` : ''}</div></div></article>`).join('\n') : shows.map(s => `          <a class="show-card show-card-artwork show-card-poster" href="${file === 'index.html' ? 'links/' : ''}${escape(s.slug)}.html"><img src="${prefix}${escape(s.poster)}" alt="Poster for ${escape(s.title)}" loading="lazy" decoding="async"><div class="show-card-top"><span class="status-pill">${escape(s.status || 'Coming soon')}</span><span>${escape(s.dates)}</span></div><div class="show-card-copy"><h3>${escape(s.title)}</h3><span class="show-card-link">Explore the production <span aria-hidden="true">↗</span></span></div></a>`).join('\n');
  const html = listings[file];
  if (!html.includes('<!-- productions:start -->') || !html.includes('<!-- productions:end -->')) throw Error(`Missing production markers in ${file}`);
  pages[file] = html.replace(/<!-- productions:start -->[\s\S]*?<!-- productions:end -->/, `<!-- productions:start -->\n${cards}\n          <!-- productions:end -->`);
}
return pages;
}
if (typeof module !== 'undefined' && module.exports) module.exports = renderProductions;
else global.renderProductions = renderProductions;
})(globalThis);
