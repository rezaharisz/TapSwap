const fs = require('fs');
const path = require('path');
const { Resvg } = require('@resvg/resvg-js');
const mark = require('../src/assets/app-icons/logo-mark');

const OUT = path.join(__dirname, '..', 'src', 'assets', 'app-icons');
const FONT = path.join(__dirname, '..', 'src', 'assets', 'fonts', 'Poppins-Bold.ttf');
const S = mark.viewBox;
const { colors: c } = mark;

const gradient = `<defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
  <stop offset="0" stop-color="${c.gradientFrom}"/><stop offset="1" stop-color="${c.gradientTo}"/></linearGradient></defs>`;

const markSvg = (scale, { arrows = c.arrows, coin = c.coin, ring = c.coinRing, dy = 0 } = {}) => {
  const t = `translate(${S / 2} ${S / 2 + dy}) scale(${scale}) translate(${-mark.center.x} ${-mark.center.y})`;
  const { x, y } = mark.center;
  return `<g transform="${t}">
    ${mark.arrows
      .map(
        a => `<path d="${a.arc}" fill="none" stroke="${arrows}" stroke-width="${mark.arrowWidth}" stroke-linecap="round"/>
              <path d="${a.head}" fill="${arrows}" stroke="${arrows}" stroke-width="16" stroke-linejoin="round"/>`,
      )
      .join('')}
    <circle cx="${x}" cy="${y}" r="${mark.coin.r}" fill="${coin}"/>
    <circle cx="${x}" cy="${y}" r="${mark.coin.ringR}" fill="none" stroke="${ring}" stroke-width="${mark.coin.ringWidth}"/>
  </g>`;
};

const betaPill = (cy, width, height) => `
  <rect x="${S / 2 - width / 2}" y="${cy - height / 2}" width="${width}" height="${height}" rx="${height / 2}"
        fill="${c.accent}" stroke="${c.gradientTo}" stroke-width="${height * 0.08}"/>
  <text x="${S / 2}" y="${cy + height * 0.2}" text-anchor="middle" font-family="Poppins" font-weight="700"
        font-size="${height * 0.56}" letter-spacing="${height * 0.04}" fill="${c.gradientTo}">BETA</text>`;

const svg = body => `<svg xmlns="http://www.w3.org/2000/svg" width="${S}" height="${S}" viewBox="0 0 ${S} ${S}">${body}</svg>`;
const background = `${gradient}<rect width="${S}" height="${S}" fill="url(#bg)"/>`;

const files = {
  'icon-prod.png': svg(`${background}${markSvg(0.8)}`),
  'icon-staging.png': svg(`${background}${markSvg(0.7, { dy: -40 })}${betaPill(880, 330, 112)}`),
  'adaptive-foreground-prod.png': svg(markSvg(0.6)),
  'adaptive-foreground-staging.png': svg(`${markSvg(0.52, { dy: -40 })}${betaPill(748, 236, 76)}`),
  'adaptive-background.png': svg(background),
  'adaptive-monochrome.png': svg(`<defs><mask id="m">${markSvg(0.6, { arrows: '#fff', coin: '#fff', ring: '#000' })}</mask></defs>
    <rect width="${S}" height="${S}" fill="#fff" mask="url(#m)"/>`),
  'splash.png': svg(markSvg(0.92)),
  'favicon.png': svg(`${gradient}<rect width="${S}" height="${S}" rx="${S * 0.22}" fill="url(#bg)"/>${markSvg(0.78)}`),
};

const SIZES = { 'favicon.png': 64 };

const SERVER_OUT = path.join(__dirname, '..', '..', 'server', 'public');
const serverFiles = { 'icon.png': files['favicon.png'] };
const SERVER_SIZES = { 'icon.png': 256 };

const render = (dir, name, source, size) => {
  const resvg = new Resvg(source, {
    fitTo: { mode: 'width', value: size },
    font: { fontFiles: [FONT], loadSystemFonts: false, defaultFontFamily: 'Poppins' },
  });
  fs.writeFileSync(path.join(dir, name), resvg.render().asPng());
  console.log(`  ${path.relative(process.cwd(), path.join(dir, name))}`);
};

fs.mkdirSync(OUT, { recursive: true });
for (const [name, source] of Object.entries(files)) render(OUT, name, source, SIZES[name] ?? S);
fs.mkdirSync(SERVER_OUT, { recursive: true });
for (const [name, source] of Object.entries(serverFiles)) render(SERVER_OUT, name, source, SERVER_SIZES[name]);
