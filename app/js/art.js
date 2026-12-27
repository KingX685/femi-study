'use strict';
// Every drawing in the app: icons, Femi, the desk scene, the 206-bone skeleton and the game pictures.
F.icons = {
  down: '<path d="M12 4v11.5M7 11l5 5 5-5M5 20h14"/>',
  today: '<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M8 3v4M16 3v4M8.5 14l2.5 2.5 4.5-5"/>',
  learn: '<path d="M12 6.5C10 4.9 7 4.5 3.5 4.7v13.6c3.5-.2 6.5.2 8.5 1.9 2-1.7 5-2.1 8.5-1.9V4.7C17 4.5 14 4.9 12 6.5zM12 6.5v13.7"/>',
  play: '<path d="M7.5 7h9a5 5 0 0 1 4.9 5.9l-.5 2.9a2.6 2.6 0 0 1-4.6 1.1L14.8 15H9.2l-1.5 1.9a2.6 2.6 0 0 1-4.6-1.1l-.5-2.9A5 5 0 0 1 7.5 7z"/><path d="M8 9.7v3M6.5 11.2h3M15.6 10h.01M17.4 12.2h.01"/>',
  theory: '<path d="M4 20l1-4.5L16.2 4.3a2 2 0 0 1 2.8 0l.7.7a2 2 0 0 1 0 2.8L8.5 19 4 20zM14 6.5l3.5 3.5M13 20h7"/>',
  me: '<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5c.9-4 3.9-6 7.5-6s6.6 2 7.5 6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', back: '<path d="M15 5l-7 7 7 7"/>', next: '<path d="M9 5l7 7-7 7"/>', check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  listen: '<path d="M4 15v-3a8 8 0 0 1 16 0v3"/><rect x="3" y="14" width="4.5" height="7" rx="2"/><rect x="16.5" y="14" width="4.5" height="7" rx="2"/>',
  pause: '<path d="M8.5 5.5v13M15.5 5.5v13" stroke-width="3.4"/>', go: '<path d="M7.5 5v14l11-7z" fill="currentColor"/>',
  pic: '<rect x="3" y="4.5" width="18" height="15" rx="3"/><circle cx="8.5" cy="10" r="1.7"/><path d="M4 17.5l5-4 3.5 3 3.5-3.5 4.5 4"/>',
  bulb: '<path d="M9 17.5h6M10 21h4M8.5 14.8C6.8 13.6 6 12 6 10a6 6 0 0 1 12 0c0 2-.8 3.6-2.5 4.8-.4.3-.5.7-.5 1.2v1.5H9V16c0-.5-.1-.9-.5-1.2z"/>',
  chat: '<path d="M4 5.5h16a1 1 0 0 1 1 1V16a1 1 0 0 1-1 1h-8l-5 4v-4H4a1 1 0 0 1-1-1V6.5a1 1 0 0 1 1-1z"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5.2l3.3 2"/>',
  camera: '<path d="M4 7.5h3.2L9 5h6l1.8 2.5H20a1 1 0 0 1 1 1V18a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8.5a1 1 0 0 1 1-1z"/><circle cx="12" cy="13" r="3.5"/>',
  file: '<path d="M6 3h8l5 5v12a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z"/><path d="M14 3v5h5M8.5 13h7M8.5 17h5"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6.5 7l1 13h9l1-13M10 11v5M14 11v5"/>', zoom: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21M10.5 8v5M8 10.5h5"/>',
  bone: '<path d="M8 13.6l5.6-5.6a2.7 2.7 0 1 1 4.6-2.2 2.7 2.7 0 1 1-2.2 4.6L10.4 16a2.7 2.7 0 1 1-4.6 2.2A2.7 2.7 0 1 1 8 13.6z"/>',
  redo: '<path d="M20 11a8 8 0 0 0-14.5-3.5L4 9M4 4.5V9h4.5M4 13a8 8 0 0 0 14.5 3.5L20 15M20 19.5V15h-4.5"/>',
  flag: '<path d="M5 21V4M5 4.5c4-2 6 2 10 0 1.6-.8 3-.8 4-.5v9c-1-.3-2.4-.3-4 .5-4 2-6-2-10 0"/>', heart: '<path d="M12 20S4 15 4 9.3A4.3 4.3 0 0 1 12 7a4.3 4.3 0 0 1 8 2.3C20 15 12 20 12 20z"/>',
  tune: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>', book: '<path d="M5 4.5A1.5 1.5 0 0 1 6.5 3H19v15H6.5A1.5 1.5 0 0 0 5 19.5zM5 19.5A1.5 1.5 0 0 0 6.5 21H19v-3"/>'
};

const INK = '#12302E', CREAM = '#FFF6DF', BUTTER = '#FFD666', CORAL = '#FF5A4E', TEAL = '#0E8079';
// The union of several shapes with one clean outline: draw them all fat in ink, then again in colour.
const solid = (shapes, fill, w = 9, line = INK) => `<g fill="${line}" stroke="${line}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round">${shapes}</g><g fill="${fill}" stroke="none">${shapes}</g>`;

let artId = 0;
F.femiBody = function (mood = 'happy') {
  const id = 'fb' + (++artId);
  const body = '<circle cx="42" cy="34" r="25"/><path d="M34 52 L58 28 L112 44 C108 74 104 98 106 118 C108 134 116 138 120 156 L98 160 C92 150 86 147 80 147 C74 147 68 150 62 160 L40 156 C44 138 52 134 54 118 C55 96 54 80 50 66 Z"/><circle cx="97" cy="42" r="19"/><circle cx="55" cy="163" r="18.5"/><circle cx="105" cy="163" r="18.5"/>';
  const arm = (d, x, y) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round"/><circle cx="${x}" cy="${y}" r="7" fill="${CREAM}" stroke="${INK}" stroke-width="4"/>`;
  const eye = (dx, dy) => `<g class="blink"><circle cx="${67 + dx}" cy="${84 + dy}" r="5" fill="${INK}"/><circle cx="${93 + dx}" cy="${84 + dy}" r="5" fill="${INK}"/><circle cx="${68.6 + dx}" cy="${82 + dy}" r="1.7" fill="#fff"/><circle cx="${94.6 + dx}" cy="${82 + dy}" r="1.7" fill="#fff"/></g>`;
  const shut = `<path d="M61 85q6 5 12 0M87 85q6 5 12 0" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`;
  const joy = `<path d="M61 87q6-8 12 0M87 87q6-8 12 0" fill="none" stroke="${INK}" stroke-width="4.4" stroke-linecap="round"/>`;
  const M = {
    happy: [eye(0, 0) + `<path d="M71 96q9 9 18 0" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`, arm('M54 112C40 118 34 126 32 134', 31, 137), `<g class="wave">${arm('M106 110C120 106 128 94 130 82', 131, 78)}</g>`],
    cheer: [joy + `<path d="M69 95h22q-2 13-11 13t-11-13z" fill="${INK}"/><path d="M74 105q6-4 12 0-3 3-6 3t-6-3z" fill="${CORAL}"/>`, arm('M54 110C38 106 28 94 24 78', 23, 74), arm('M106 110C122 106 132 94 136 78', 137, 74)],
    think: [eye(1.5, -2.5) + `<path d="M75 99h11" stroke="${INK}" stroke-width="4" stroke-linecap="round"/><path d="M60 72q6-4 11-1" fill="none" stroke="${INK}" stroke-width="3.4" stroke-linecap="round"/>`, arm('M54 114C42 122 38 128 38 138', 38, 140), arm('M107 119C130 124 126 102 102 107', 98, 107)],
    sleep: [shut + `<path d="M76 98q4 3 8 0" fill="none" stroke="${INK}" stroke-width="3.6" stroke-linecap="round"/>`, arm('M54 114C44 122 40 130 40 138', 40, 140), arm('M106 114C116 122 120 130 120 138', 120, 140)],
    oops: [eye(0, 1) + `<ellipse cx="80" cy="100" rx="4.6" ry="5.6" fill="${INK}"/><path d="M59 73l10-3M101 73l-10-3" stroke="${INK}" stroke-width="3.4" stroke-linecap="round"/>`, arm('M54 112C42 110 40 104 44 96', 46, 93), arm('M106 112C118 110 120 104 116 96', 114, 93)]
  }[mood];
  const over = mood === 'think';
  return M[1] + (over ? '' : M[2]) + solid(body, CREAM) +
    `<clipPath id="${id}">${body}</clipPath><g clip-path="url(#${id})"><path d="M118 20 C96 60 98 110 92 190 L140 190 L140 20Z" fill="#F3DDB0"/><path d="M20 30q4-16 20-19" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round"/></g>` +
    `<circle cx="59" cy="95" r="5.5" fill="${CORAL}" opacity=".45"/><circle cx="101" cy="95" r="5.5" fill="${CORAL}" opacity=".45"/>` +
    `<path d="M57 111C60 130 70 134 80 134S100 130 103 111M80 134v2" fill="none" stroke="${TEAL}" stroke-width="5" stroke-linecap="round"/><circle cx="80" cy="140" r="6.5" fill="#DDE9E7" stroke="${TEAL}" stroke-width="4"/>` + M[0] + (over ? M[2] : '') +
    (mood === 'sleep' ? `<g fill="none" stroke="${CORAL}" stroke-width="4.4" stroke-linejoin="round" stroke-linecap="round"><path d="M118 16h12l-12 12h12M134 -2h9l-9 9h9"/></g>` : '');
};
F.femi = (mood, size = 96) => `<svg class="femi ${mood || 'happy'}" viewBox="8 -4 140 192" width="${Math.round(size * .73)}" height="${size}" aria-hidden="true">${F.femiBody(mood)}</svg>`;

// Professor Patella, a stern kneecap who guards the exam hall.
F.prof = function (mood = 'stern', size = 110) {
  const cap = `<path d="M70 4L128 24 70 44 12 24Z" fill="${INK}"/><path d="M40 34v14c18 9 42 9 60 0V34L70 44z" fill="#1E4B48"/><path d="M122 26v22" stroke="${BUTTER}" stroke-width="4" stroke-linecap="round"/><circle cx="122" cy="52" r="5" fill="${BUTTER}"/>`;
  const face = '<path d="M70 42C104 40 126 54 124 82 C122 112 92 150 70 152 C48 150 18 112 16 82 C14 54 36 40 70 42Z"/>';
  const eyes = mood === 'beat' ? `<path d="M42 78l14 12M56 78L42 90M84 78l14 12M98 78L84 90" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>` : `<circle cx="50" cy="85" r="5" fill="${INK}"/><circle cx="90" cy="85" r="5" fill="${INK}"/><path d="M36 66l20 5M104 66l-20 5" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`;
  return `<svg class="prof ${mood}" viewBox="0 -4 140 168" width="${Math.round(size * .83)}" height="${size}" aria-hidden="true">${solid(face, '#F2D9A6')}<path d="M100 48C124 60 116 112 74 148C104 140 124 108 124 82C124 62 116 52 100 48Z" fill="#DDBB7C"/>${cap}<g fill="#fff" fill-opacity=".55" stroke="${CORAL}" stroke-width="5"><circle cx="50" cy="84" r="17"/><circle cx="90" cy="84" r="17"/><path d="M67 82q3-3 6 0"/></g>${eyes}<path d="M44 114C54 104 64 106 70 112 76 106 86 104 96 114 86 120 76 120 70 116 64 120 54 120 44 114Z" fill="${INK}"/></svg>`;
};

// Wax-print cloth made of cells and crossed femurs. Used for curtains, book spines and headers.
F.wax = function (id, a, b, c, d, s = 1) {
  const bone = `<g fill="${c}"><rect x="-17" y="-3.4" width="34" height="6.8" rx="2"/><circle cx="-18" cy="-4.6" r="5"/><circle cx="-18" cy="4.6" r="5"/><circle cx="18" cy="-4.6" r="5"/><circle cx="18" cy="4.6" r="5"/></g>`;
  const at = (x, y) => `<g transform="translate(${x} ${y})"><circle r="25" fill="${d}"/><g transform="rotate(45)">${bone}</g><g transform="rotate(-45)">${bone}</g></g>`;
  const dots = Array.from({ length: 12 }, (_, i) => { const t = i * Math.PI / 6; return `<circle cx="${(48 + 32 * Math.cos(t)).toFixed(1)}" cy="${(48 + 32 * Math.sin(t)).toFixed(1)}" r="3" fill="${c}"/>`; }).join('');
  return `<pattern id="${id}" width="96" height="96" patternUnits="userSpaceOnUse" patternTransform="scale(${s})"><rect width="96" height="96" fill="${a}"/>${at(0, 0)}${at(96, 0)}${at(0, 96)}${at(96, 96)}<circle cx="48" cy="48" r="25" fill="${b}"/><circle cx="48" cy="48" r="18" fill="${a}"/><circle cx="48" cy="48" r="12.5" fill="${d}"/><circle cx="48" cy="48" r="6" fill="${c}"/>${dots}</pattern>`;
};

F.partOfDay = (h = new Date().getHours()) => h >= 5 && h < 11 ? 'morning' : h >= 11 && h < 16 ? 'afternoon' : h >= 16 && h < 19 ? 'evening' : 'night';

// Femi's desk by the window. The sky follows the clock, the plant grows with her study days.
F.scene = function (o = {}) {
  const id = 'sc' + (++artId), part = o.part || F.partOfDay(), night = part === 'night', dusk = part === 'evening';
  const sky = { morning: ['#9ADAF0', '#FFE7B8'], afternoon: ['#58B9EC', '#CBEEFB'], evening: ['#F26B5B', '#FFD27A'], night: ['#0C2344', '#2D5A93'] }[part];
  const sun = { morning: [586, 118, 20, '#FFF1B8'], afternoon: [566, 62, 22, '#FFF6D0'], evening: [520, 150, 26, '#FFF0B0'], night: [560, 66, 17, '#F6F2DA'] }[part];
  const wall = night ? '#0A4C48' : '#0E8079', wall2 = night ? '#083F3C' : '#0B716B', near = night ? '#0A1B33' : dusk ? '#7A2F3A' : '#2F7D5B', far = night ? '#17375F' : dusk ? '#B9504C' : '#7FB79A';
  const roofs = `<path d="M430 178V150l18-13 18 13v-8l22-15 22 15v14l16-9 20 12v-20l22-14 24 14v39Z" fill="${far}"/>`;
  const palm = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})" fill="none" stroke="${near}" stroke-linecap="round"><path d="M0 60C4 38 2 18-2 0" stroke-width="6"/><path d="M-2 0C-16-14-32-10-38 2M-2 0C-12-24-30-26-38-20M-2 0C0-24 14-32 26-28M-2 0C16-16 32-10 38 2M-2 0C10-6 22 4 26 16M-2 0C-14-4-24 8-26 18" stroke-width="6"/></g>`;
  const stars = night ? [[455, 52], [486, 84], [520, 46], [596, 100], [506, 112], [470, 122]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.8" fill="#fff"/>`).join('') : '';
  const book = (x, y, w, f, t, name, h = 30) => `<g><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="5" fill="${f}"/><path d="M${x + 11} ${y}v${h}M${x + w - 15} ${y}v${h}" stroke="${t}" stroke-width="5" opacity=".28"/><text x="${x + 24}" y="${y + h / 2 + 5.4}" font-size="15.5" font-weight="700" fill="${t}">${F.esc(name)}</text></g>`;
  const names = o.books || ['Embryology', 'Upper limb', 'Lower limb'];
  const cols = [[BUTTER, INK], [CORAL, '#fff'], ['#2F66D6', '#fff']];
  const leaves = F.clamp(o.leaves || 0, 0, 12), leaf = Array.from({ length: Math.max(1, leaves) }, (_, i) => { const y = 170 - 8 - i * 6.2, s = i % 2 ? 1 : -1; return `<path d="M618 ${y}q${s * 9}-12 ${s * 21}-7q${-s * 5} 11 ${-s * 21} 7z" fill="${i % 3 ? '#3FAE6B' : '#2E9458'}"/>`; }).join('');
  const lamp = `<g transform="translate(66 0)"><path d="M824 300c0-46-6-70 16-104" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round"/><path d="M806 176l52 6-9 34-46-8z" fill="${CORAL}"/><rect x="800" y="294" width="54" height="10" rx="5" fill="${INK}"/></g>`;
  return `<svg class="scene" viewBox="0 0 1200 360" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs><linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${sky[0]}"/><stop offset="1" stop-color="${sky[1]}"/></linearGradient>${F.wax(id + 'w', '#FF5A4E', BUTTER, CREAM, '#8E1F3A', .56)}<clipPath id="${id}c"><rect x="432" y="30" width="174" height="150"/></clipPath></defs>
<rect width="1200" height="360" fill="${wall}"/><rect y="238" width="1200" height="60" fill="${wall2}"/>
<g transform="translate(70 26)"><rect width="196" height="236" rx="6" fill="#0A5D58"/><rect x="8" y="8" width="180" height="220" fill="${CREAM}"/><g transform="translate(50 26) scale(.46)">${F.skeletonBody(206, '#0E8079', '#E9DDBE')}</g></g>
<g transform="translate(944 40)"><rect y="92" width="240" height="12" fill="#C9822B"/><rect y="204" width="240" height="12" fill="#C9822B"/>${[[6, 30, 62, '#FFD666'], [40, 24, 72, '#F6EFD8'], [68, 34, 56, '#FF5A4E'], [106, 22, 76, '#2F66D6'], [132, 30, 66, '#F6EFD8'], [176, 26, 70, '#8E1F3A']].map(([x, w, h, c]) => `<rect x="${x}" y="${92 - h}" width="${w}" height="${h}" rx="2" fill="${c}"/>`).join('')}${[[10, 26, 70, '#F6EFD8'], [40, 34, 60, '#2F66D6'], [140, 28, 74, '#FFD666'], [172, 22, 64, '#FF5A4E'], [198, 30, 72, '#F6EFD8']].map(([x, w, h, c]) => `<rect x="${x}" y="${204 - h}" width="${w}" height="${h}" rx="2" fill="${c}"/>`).join('')}</g>
<rect x="422" y="20" width="194" height="170" rx="4" fill="${CREAM}"/><g clip-path="url(#${id}c)"><rect x="432" y="30" width="174" height="150" fill="url(#${id}s)"/>${stars}<circle cx="${sun[0]}" cy="${sun[1]}" r="${sun[2]}" fill="${sun[3]}"/>${night ? `<circle cx="553" cy="60" r="14" fill="${sky[0]}"/>` : ''}${roofs}${palm(470, 118, 1)}${palm(500, 136, .7)}</g>
<path d="M519 30v150M432 104h174" stroke="${CREAM}" stroke-width="7"/><rect x="410" y="186" width="250" height="12" rx="3" fill="${CREAM}"/><rect x="410" y="195" width="250" height="5" fill="#E2CFA2"/>
<path d="M400 12h60c-2 60-8 96-34 128 8 18 10 40 6 66h-32z" fill="url(#${id}w)"/><path d="M424 134l14 10" stroke="${BUTTER}" stroke-width="8" stroke-linecap="round"/>
<path d="M392 8h252" stroke="#C9822B" stroke-width="8" stroke-linecap="round"/><circle cx="390" cy="8" r="7" fill="#C9822B"/><circle cx="646" cy="8" r="7" fill="#C9822B"/>
<path d="M618 170V${168 - 6.4 * Math.max(1, leaves)}" stroke="#2E9458" stroke-width="4" stroke-linecap="round"/>${leaf}<path d="M602 166h32l-5 22h-22z" fill="${CORAL}"/><rect x="599" y="162" width="38" height="8" rx="2" fill="#D93A2F"/>
${lamp}${night ? `<path d="M872 208L848 300H966L916 216Z" fill="${BUTTER}" opacity=".22"/>` : ''}
<ellipse cx="720" cy="304" rx="54" ry="8" fill="#B36F1E" opacity=".5"/><rect y="298" width="1200" height="62" fill="#F0AE45"/><rect y="298" width="1200" height="8" fill="#FFCB73"/><rect y="340" width="1200" height="20" fill="#D38F2C"/>
<ellipse cx="720" cy="318" rx="58" ry="7" fill="#C9822B"/><g transform="translate(630 108) scale(1.12)">${F.femiBody(o.mood || 'happy')}</g>
<ellipse cx="516" cy="322" rx="104" ry="6" fill="#C9822B"/>${book(434, 288, 166, cols[2][0], cols[2][1], names[2] || '', 32)}${book(444, 257, 150, cols[1][0], cols[1][1], names[1] || '', 31)}${book(430, 227, 158, cols[0][0], cols[0][1], names[0] || '', 30)}</svg>`;
};

// The adult skeleton has 206 bones. She earns them one by one, from the feet up. Counts are the real ones.
F.boneSets = [['feet', 52, 'the feet: 26 bones in each'], ['leg', 4, 'both legs: 2 tibiae and 2 fibulae'], ['knee', 2, 'the kneecaps'], ['thigh', 2, 'the femurs, the longest bones you have'], ['hip', 2, 'the hip bones'], ['tail', 2, 'the sacrum and coccyx'], ['lumbar', 5, 'the 5 lumbar vertebrae'], ['thoracic', 12, 'the 12 thoracic vertebrae'], ['ribs', 24, 'the 24 ribs'], ['sternum', 1, 'the sternum'], ['hands', 54, 'the hands: 27 bones in each'], ['forearm', 4, 'the forearms: 2 radii and 2 ulnae'], ['arm', 2, 'the humeri'], ['collar', 2, 'the clavicles'], ['blade', 2, 'the scapulae'], ['neck', 7, 'the 7 cervical vertebrae'], ['hyoid', 1, 'the hyoid'], ['jaw', 1, 'the mandible'], ['face', 13, 'the other 13 facial bones'], ['skull', 8, 'the 8 cranial bones'], ['ear', 6, 'the 6 tiny ear bones']];
F.boneStage = function (n) { let at = 0; for (const [k, c, t] of F.boneSets) { if (n < at + c) return { key: k, have: n - at, need: c, text: t }; at += c; } return { key: 'done', have: 1, need: 1, text: 'the whole skeleton' }; };
F.skeletonBody = function (n, on, off) {
  const two = d => `<g>${d}</g><g transform="matrix(-1 0 0 1 200 0)">${d}</g>`;
  const line = (d, w) => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const rows = (y, k, gap, w) => Array.from({ length: k }, (_, i) => `<rect x="${100 - w / 2}" y="${y + i * gap}" width="${w}" height="${gap - 2.4}" rx="2"/>`).join('');
  const P = {
    feet: two('<path d="M80 392c-6 0-14 8-24 14-4 3-2 9 4 9h26c5 0 6-4 5-9l-2-12z"/>'), leg: two(line('M84 312L83 386', 9) + line('M73 318L74 382', 4.6)), knee: two('<circle cx="83" cy="300" r="7"/>'),
    thigh: two(line('M74 214L83 288', 11) + '<circle cx="80" cy="208" r="8"/>'), hip: two('<path d="M95 176c-16-14-34-10-36 6-1 14 8 20 14 30 6 8 16 8 20 2 4-8-6-14-2-22 2-4 6-8 4-16z"/>'), tail: '<path d="M91 178h18l-5 22-4 8-4-8z"/>',
    lumbar: rows(144, 5, 6.6, 15), thoracic: rows(88, 12, 4.7, 12), ribs: two([0, 1, 2, 3, 4, 5, 6].map(i => line(`M95 ${90 + i * 7.4}C${76 - Math.min(i, 4) * 3} ${86 + i * 7.4} ${66 - Math.min(i, 4) * 2.4} ${98 + i * 7.6} ${74 - Math.min(i, 4) * 1.6} ${108 + i * 7.6}${i < 5 ? `L94 ${104 + i * 6}` : ''}`, 3.4)).join('')), sternum: '<path d="M95 94h10v42l-5 6-5-6z"/>',
    hands: two('<path d="M34 224c-7 4-10 14-9 24l3 12c1 4 5 4 5 0l1-10 1 14c0 4 5 4 5 0l1-14 2 11c1 4 5 3 5-1l-1-14 4 6c3 3 6 0 4-4l-6-16c-3-7-9-11-15-8z"/>'), forearm: two(line('M46 162L38 216', 5) + line('M54 164L46 216', 5)), arm: two(line('M62 98L51 154', 8.5)), collar: two(line('M96 88C84 82 76 90 64 88', 5)), blade: two('<path d="M66 94l16 4-6 28z"/>'),
    neck: rows(56, 7, 4.4, 11), hyoid: '<path d="M93 57q7 5 14 0" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round"/>', jaw: '<path d="M78 38c1 12 9 18 22 18s21-6 22-18l-6 1c-2 7-7 9-16 9s-14-2-16-9z"/>', face: '<path d="M80 26h40l-3 14c-3 5-9 6-17 6s-14-1-17-6z"/>', skull: '<path d="M74 24C74 6 86-4 100-4s26 10 26 28c0 5-2 8-6 8H80c-4 0-6-3-6-8z"/>', ear: '<circle cx="74" cy="30" r="3.4"/><circle cx="126" cy="30" r="3.4"/>'
  };
  let at = 0, back = '', front = '';
  for (const [k, c] of F.boneSets) { const f = F.clamp((n - at) / c, 0, 1); at += c; back += `<g color="${off}" fill="${off}">${P[k]}</g>`; if (f > 0) front += `<g color="${on}" fill="${on}" opacity="${f < 1 ? (.35 + .5 * f).toFixed(2) : 1}">${P[k]}</g>`; }
  return back + front + (n >= 192 ? '' : '') + `<g fill="${n >= 179 ? '#12302E' : 'none'}" opacity=".85"><ellipse cx="90" cy="27" rx="5.6" ry="6.4"/><ellipse cx="110" cy="27" rx="5.6" ry="6.4"/><path d="M100 34l3 6h-6z"/></g>`;
};
F.skeleton = (n, h = 300, on = CREAM, off = 'rgba(255,255,255,.16)') => `<svg class="skel" viewBox="14 -10 172 430" width="${Math.round(h * .4)}" height="${h}" role="img" aria-label="${n} of 206 bones collected">${F.skeletonBody(n, on, off)}</svg>`;

// Small pictures for the games.
F.gameArt = {
  match: `<rect x="12" y="16" width="58" height="34" rx="8" fill="${CREAM}"/><rect x="90" y="16" width="58" height="34" rx="8" fill="${BUTTER}"/><rect x="12" y="62" width="58" height="34" rx="8" fill="${BUTTER}"/><rect x="90" y="62" width="58" height="34" rx="8" fill="${CREAM}"/><path d="M70 33C82 33 78 79 90 79M70 79C82 79 78 33 90 33" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/><path d="M24 33h28M102 79h28M24 79h20M102 33h32" stroke="${INK}" stroke-width="5" stroke-linecap="round" opacity=".5"/>`,
  order: `<path d="M8 96h144" stroke="${INK}" stroke-width="5" stroke-linecap="round"/><rect x="20" y="68" width="36" height="28" fill="${BUTTER}"/><rect x="62" y="46" width="36" height="50" fill="${CREAM}"/><rect x="104" y="20" width="36" height="76" fill="${BUTTER}"/><g font-size="22" font-weight="800" fill="${INK}" text-anchor="middle"><text x="38" y="90">1</text><text x="80" y="78">2</text><text x="122" y="64">3</text></g>`,
  label: `<g transform="translate(66 60) rotate(-28)">${solid('<rect x="-44" y="-9" width="88" height="18"/><circle cx="-46" cy="-11" r="13"/><circle cx="-46" cy="11" r="13"/><circle cx="46" cy="-11" r="13"/><circle cx="46" cy="11" r="13"/>', CREAM, 7)}</g><path d="M84 46L112 26" stroke="${INK}" stroke-width="4"/><rect x="104" y="6" width="48" height="30" rx="8" fill="${BUTTER}" stroke="${INK}" stroke-width="4"/><text x="128" y="29" font-size="22" font-weight="800" fill="${INK}" text-anchor="middle">?</text>`,
  cap: `<path d="M34 74C30 38 52 18 82 18s50 22 48 52z" fill="${CORAL}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><path d="M82 18c-14 14-18 34-16 54M82 18c18 12 26 30 26 52" fill="none" stroke="${INK}" stroke-width="3.4" opacity=".55"/><path d="M34 74c30-10 66-10 96-4 14 4 22 12 24 20-40-12-84-14-120-4-8 0-6-10 0-12z" fill="${BUTTER}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><circle cx="82" cy="17" r="5" fill="${INK}"/>`,
  ward: `<path d="M16 34v64M144 58v40M16 82h128" stroke="${INK}" stroke-width="6" stroke-linecap="round"/><rect x="22" y="56" width="120" height="24" rx="8" fill="${CREAM}"/><path d="M60 54h66c12 0 18 8 18 26H60z" fill="#2F66D6"/><circle cx="42" cy="50" r="15" fill="#8A5636" stroke="${INK}" stroke-width="4"/><path d="M36 50h.1M46 50h.1" stroke="${INK}" stroke-width="5" stroke-linecap="round"/><path d="M36 58q5-4 10 0" stroke="${INK}" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M112 12v24M100 24h24" stroke="${CORAL}" stroke-width="8" stroke-linecap="round"/>`,
  teach: `<rect x="62" y="10" width="90" height="62" rx="6" fill="${INK}"/><path d="M76 28h46M76 42h60M76 56h30" stroke="${CREAM}" stroke-width="5" stroke-linecap="round"/><path d="M76 72l-6 26M138 72l6 26" stroke="${INK}" stroke-width="5" stroke-linecap="round"/><g transform="translate(-6 22) scale(.46)">${F.femiBody('think')}</g>`,
  boss: `<g transform="translate(38 2) scale(.64)">${F.prof('stern', 168).replace(/^<svg[^>]*>|<\/svg>$/g, '')}</g><path d="M14 22l12 12M26 22L14 34M136 70l12 12M148 70l-12 12" stroke="${CORAL}" stroke-width="6" stroke-linecap="round"/>`
};
F.gamePic = k => `<svg viewBox="0 0 160 108" aria-hidden="true">${F.gameArt[k]}</svg>`;
