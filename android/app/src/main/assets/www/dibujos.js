// =====================================================================
//  Dibujos estilo emoji de cada raza (SVG generado con código)
//  Cada raza se describe con "rasgos": color, orejas, hocico, manchas...
// =====================================================================
(function () {
  // c = color base · h = hocico · o = orejas · s = color de las marcas
  // orejas: paradas | grandes | altas | murcielago | semicaidas | pequenas | caidas | largas
  // hocico: largo | medio | chato · patron: silla | mascara | antifaz | blaze | urajiro | manchas | parches | mitad
  // pelo: esponjoso | largo | rizado · extras: arrugas, barba, cejas, mono, lengua, ojosAzules, ojosGrandes
  const RAZAS = {
    labrador:       { n: 'Labrador',          dogCeo: 'labrador',          a: ['labrador'], t: { c: '#E7BE78', h: '#F2D7A6', orejas: 'caidas', o: '#D9A95F', hocico: 'medio', lengua: 1 } },
    golden:         { n: 'Golden Retriever',  dogCeo: 'retriever/golden',  a: ['golden', 'golden retriever', 'retriever dorado', 'cobrador dorado'], t: { c: '#D99A3D', h: '#EDBE74', orejas: 'caidas', o: '#C7832B', hocico: 'medio', lengua: 1 } },
    pastor_aleman:  { n: 'Pastor Alemán',     dogCeo: 'germanshepherd',    a: ['pastor aleman', 'german shepherd', 'ovejero aleman'], t: { c: '#C98A45', h: '#2B2220', orejas: 'altas', o: '#2B2220', s: '#2B2220', patron: 'silla', hocico: 'largo' } },
    bulldog_frances:{ n: 'Bulldog Francés',   dogCeo: 'bulldog/french',    a: ['bulldog frances', 'french bulldog', 'frenchie'], t: { c: '#D8B98E', h: '#4A3B33', orejas: 'murcielago', o: '#C9A577', hocico: 'chato', arrugas: 1, ojosGrandes: 1 } },
    bulldog_ingles: { n: 'Bulldog Inglés',    dogCeo: 'bulldog/english',   a: ['bulldog ingles', 'english bulldog', 'bulldog'], t: { c: '#F4EEE4', h: '#F4EEE4', s: '#C98A4E', patron: 'parches', orejas: 'pequenas', o: '#C98A4E', hocico: 'chato', arrugas: 1, papada: 1 } },
    beagle:         { n: 'Beagle',            dogCeo: 'beagle',            a: ['beagle'], t: { c: '#C9853F', h: '#FAF6EF', s: '#FAF6EF', patron: 'blaze', orejas: 'largas', o: '#A9652A', hocico: 'medio' } },
    caniche:        { n: 'Caniche',           dogCeo: 'poodle/standard',   a: ['caniche', 'poodle', 'french poodle'], t: { c: '#F3E6D6', h: '#F7EEE3', orejas: 'caidas', o: '#EBDAC4', hocico: 'largo', pelo: 'rizado' } },
    chihuahua:      { n: 'Chihuahua',         dogCeo: 'chihuahua',         a: ['chihuahua'], t: { c: '#E3B27B', h: '#F0CFA5', orejas: 'grandes', o: '#D99F62', hocico: 'chato', ojosGrandes: 1 } },
    husky:          { n: 'Husky',             dogCeo: 'husky',             a: ['husky', 'husky siberiano', 'siberian husky'], t: { c: '#6E7682', h: '#FFFFFF', s: '#FFFFFF', patron: 'antifaz', orejas: 'paradas', o: '#5E6672', hocico: 'medio', ojosAzules: 1 } },
    malamute:       { n: 'Malamute',          dogCeo: 'malamute',          a: ['malamute', 'alaskan malamute', 'malamute de alaska'], t: { c: '#7A6E66', h: '#FFFFFF', s: '#FFFFFF', patron: 'antifaz', orejas: 'paradas', o: '#6A5F58', hocico: 'medio', pelo: 'esponjoso' } },
    pug:            { n: 'Pug',               dogCeo: 'pug',               a: ['pug', 'carlino', 'doguillo'], t: { c: '#E3C496', h: '#3A302B', orejas: 'pequenas', o: '#3A302B', hocico: 'chato', arrugas: 1, ojosGrandes: 1, lengua: 1 } },
    gran_danes:     { n: 'Gran Danés',        dogCeo: 'dane/great',        a: ['gran danes', 'great dane', 'dogo aleman'], t: { c: '#C99C63', h: '#3B302A', orejas: 'caidas', o: '#B7894F', hocico: 'largo' } },
    border_collie:  { n: 'Border Collie',     dogCeo: 'collie/border',     a: ['border collie', 'collie'], t: { c: '#2A2522', h: '#FAF6EF', s: '#FAF6EF', patron: 'blaze', orejas: 'semicaidas', o: '#2A2522', hocico: 'largo', lengua: 1 } },
    shih_tzu:       { n: 'Shih Tzu',          dogCeo: 'shihtzu',           a: ['shih tzu', 'shihtzu', 'shi tzu'], t: { c: '#F6EEE2', h: '#F6EEE2', s: '#C99A5B', patron: 'mitad', orejas: 'caidas', o: '#C99A5B', hocico: 'chato', pelo: 'largo', cl: '#D9B582', mono: '#E2557A', ojosGrandes: 1 } },
    doberman:       { n: 'Dóberman',          dogCeo: 'doberman',          a: ['doberman', 'dobermann', 'doberman pinscher'], t: { c: '#241D1B', h: '#B8692F', s: '#B8692F', patron: 'mascara', orejas: 'altas', o: '#241D1B', hocico: 'largo' } },
    rottweiler:     { n: 'Rottweiler',        dogCeo: 'rottweiler',        a: ['rottweiler', 'rotweiler', 'rottweiller'], t: { c: '#241D1B', h: '#B5652C', s: '#B5652C', patron: 'mascara', orejas: 'caidas', o: '#1C1615', hocico: 'medio' } },
    dalmata:        { n: 'Dálmata',           dogCeo: 'dalmatian',         a: ['dalmata', 'dalmatian', 'dalmata'], t: { c: '#F7F4EE', h: '#F7F4EE', s: '#222', patron: 'manchas', orejas: 'caidas', o: '#F7F4EE', hocico: 'medio' } },
    boxer:          { n: 'Bóxer',             dogCeo: 'boxer',             a: ['boxer'], t: { c: '#C8813E', h: '#2E2522', s: '#FAF6EF', patron: 'blaze', orejas: 'caidas', o: '#B36F31', hocico: 'chato', arrugas: 1 } },
    salchicha:      { n: 'Salchicha',         dogCeo: 'dachshund',         a: ['salchicha', 'dachshund', 'teckel', 'perro salchicha'], t: { c: '#A9502A', h: '#BE6638', orejas: 'largas', o: '#8E3F1F', hocico: 'largo' } },
    yorkshire:      { n: 'Yorkshire',         dogCeo: 'terrier/yorkshire', a: ['yorkshire', 'yorkie', 'yorkshire terrier'], t: { c: '#C9935A', h: '#D7A56C', s: '#4B5563', patron: 'mitad', orejas: 'paradas', o: '#C9935A', hocico: 'medio', pelo: 'largo', cl: '#4B5563', mono: '#E2557A', ojosGrandes: 1 } },
    pomerania:      { n: 'Pomerania',         dogCeo: 'pomeranian',        a: ['pomerania', 'pomeranian', 'pomerano', 'lulu'], t: { c: '#E59A3C', h: '#F1BD76', orejas: 'paradas', o: '#D9892B', hocico: 'chato', pelo: 'esponjoso', ojosGrandes: 1, lengua: 1 } },
    samoyedo:       { n: 'Samoyedo',          dogCeo: 'samoyed',           a: ['samoyedo', 'samoyed'], t: { c: '#FBF8F2', h: '#FFFFFF', orejas: 'paradas', o: '#F1EADF', hocico: 'medio', pelo: 'esponjoso', lengua: 1 } },
    schnauzer:      { n: 'Schnauzer',         dogCeo: 'schnauzer/miniature', a: ['schnauzer'], t: { c: '#7D838C', h: '#C9CDD2', orejas: 'semicaidas', o: '#6B7179', hocico: 'largo', barba: '#D9DCE0', cejas: '#D9DCE0' } },
    cocker:         { n: 'Cocker Spaniel',    dogCeo: 'spaniel/cocker',    a: ['cocker', 'cocker spaniel', 'spaniel'], t: { c: '#D0893F', h: '#DDA05C', orejas: 'largas', o: '#B8722E', hocico: 'medio', orejaRizada: 1 } },
    san_bernardo:   { n: 'San Bernardo',      dogCeo: 'stbernard',         a: ['san bernardo', 'saint bernard', 'st bernard'], t: { c: '#F7F3EC', h: '#F7F3EC', s: '#A34F27', patron: 'parches', orejas: 'caidas', o: '#A34F27', hocico: 'medio', papada: 1 } },
    pitbull:        { n: 'Pitbull',           dogCeo: 'pitbull',           a: ['pitbull', 'pit bull', 'american pit bull', 'staffordshire', 'american bully', 'bully'], t: { c: '#707985', h: '#FAF6EF', s: '#FAF6EF', patron: 'blaze', orejas: 'semicaidas', o: '#636B76', hocico: 'medio', lengua: 1 } },
    shiba:          { n: 'Shiba Inu',         dogCeo: 'shiba',             a: ['shiba', 'shiba inu'], t: { c: '#D9853B', h: '#FFF7EC', s: '#FFF7EC', patron: 'urajiro', orejas: 'paradas', o: '#C9732A', hocico: 'medio' } },
    akita:          { n: 'Akita',             dogCeo: 'akita',             a: ['akita', 'akita inu'], t: { c: '#C8743A', h: '#FFF7EC', s: '#FFF7EC', patron: 'urajiro', orejas: 'paradas', o: '#B5652D', hocico: 'medio', pelo: 'esponjoso' } },
    corgi:          { n: 'Corgi',             dogCeo: 'pembroke',          a: ['corgi', 'pembroke', 'welsh corgi'], t: { c: '#DB8A3C', h: '#FFFFFF', s: '#FFFFFF', patron: 'blaze', orejas: 'grandes', o: '#C9792E', hocico: 'medio', lengua: 1 } },
    maltes:         { n: 'Maltés',            dogCeo: 'maltese',           a: ['maltes', 'maltese', 'bichon maltes'], t: { c: '#FFFFFF', h: '#FFFFFF', orejas: 'caidas', o: '#F3EEE6', hocico: 'chato', pelo: 'largo', cl: '#F6F1EA', mono: '#E2557A', ojosGrandes: 1 } },
    bichon:         { n: 'Bichón Frisé',      dogCeo: 'frise/bichon',      a: ['bichon', 'bichon frise'], t: { c: '#FFFFFF', h: '#FFFFFF', orejas: 'caidas', o: '#F3EEE6', hocico: 'chato', pelo: 'rizado', ojosGrandes: 1 } },
    basset:         { n: 'Basset Hound',      dogCeo: 'hound/basset',      a: ['basset', 'basset hound'], t: { c: '#C9853F', h: '#FAF6EF', s: '#FAF6EF', patron: 'blaze', orejas: 'largas', o: '#3A2A22', hocico: 'largo', ojosTristes: 1, papada: 1 } },
    weimaraner:     { n: 'Weimaraner',        dogCeo: 'weimaraner',        a: ['weimaraner', 'braco de weimar'], t: { c: '#9A958E', h: '#ABA69F', orejas: 'caidas', o: '#8A857E', hocico: 'largo', ojosAzules: 1 } },
    pinscher:       { n: 'Pinscher',          dogCeo: 'pinscher/miniature', a: ['pinscher', 'pinscher miniatura', 'mini pinscher'], t: { c: '#241D1B', h: '#B8692F', s: '#B8692F', patron: 'mascara', orejas: 'grandes', o: '#241D1B', hocico: 'medio', ojosGrandes: 1 } },
    bernes:         { n: 'Boyero de Berna',   dogCeo: 'mountain/bernese',  a: ['boyero de berna', 'bernes', 'bernese', 'bernes de la montana'], t: { c: '#211B19', h: '#FAF6EF', s: '#FAF6EF', patron: 'blaze', orejas: 'caidas', o: '#211B19', hocico: 'medio', cejasCafe: '#B5652C' } },
    galgo:          { n: 'Galgo',             dogCeo: 'greyhound/italian', a: ['galgo', 'greyhound', 'whippet', 'lebrel'], t: { c: '#B9A592', h: '#C9B7A5', orejas: 'semicaidas', o: '#A8937F', hocico: 'largo' } },
    criollo:        { n: 'Criollo',           dogCeo: 'mix',               a: ['criollo', 'mestizo', 'zaguate', 'callejero', 'chandoso', 'mixto'], t: { c: '#B9844E', h: '#E9D1AE', s: '#E9D1AE', patron: 'blaze', orejas: 'semicaidas', o: '#9E6D3C', hocico: 'medio', lengua: 1 } },
  };

  const norm = s => ' ' + String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim() + ' ';
  const ALIAS = [];
  Object.entries(RAZAS).forEach(([k, r]) => r.a.forEach(a => ALIAS.push([norm(a), k])));
  ALIAS.sort((x, y) => y[0].length - x[0].length); // primero los más específicos

  // Devuelve la clave de la raza que coincide con el nombre, o null
  function detectarRaza(nombre) {
    const n = norm(nombre);
    const hit = ALIAS.find(([a]) => n.includes(a));
    return hit ? hit[1] : null;
  }

  // Raza desconocida: perro genérico con color según el nombre
  const PALETA = [['#B9844E', '#E9D1AE'], ['#7A5A44', '#C9A989'], ['#2E2826', '#E9E1D6'], ['#D9A35F', '#F2D7A6'], ['#9A958E', '#D6D2CC'], ['#A9502A', '#E2A577']];
  function generico(nombre) {
    let h = 0; for (const ch of String(nombre)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    const [c, hh] = PALETA[h % PALETA.length];
    return { c, h: hh, s: hh, patron: h % 2 ? 'blaze' : '', orejas: ['semicaidas', 'caidas', 'paradas'][h % 3], o: c, hocico: 'medio', lengua: h % 3 === 0 };
  }

  let uid = 0;
  function svgPerro(t) {
    const id = 'p' + (++uid);
    const L = 'stroke="rgba(40,25,15,.18)" stroke-width="1.2"';
    const espejo = (el) => el + el.replace(/^<(\w+)/, '<$1 transform="translate(100 0) scale(-1 1)"');
    const g = [];
    const hoc = t.hocico || 'medio';
    const cab = hoc === 'chato' ? [30, 26] : hoc === 'largo' ? [25, 27] : [27, 26];
    const cy = 56;

    // ----- pelo detrás de la cabeza -----
    if (t.pelo === 'esponjoso') {
      for (let a = 0; a < 360; a += 30) {
        const r = (a * Math.PI) / 180;
        g.push(`<circle cx="${50 + 33 * Math.cos(r)}" cy="${cy + 30 * Math.sin(r)}" r="11" fill="${t.c}" ${L}/>`);
      }
      g.push(`<ellipse cx="50" cy="${cy}" rx="36" ry="33" fill="${t.c}"/>`);
    }
    if (t.pelo === 'largo') g.push(espejo(`<path d="M24 40 Q12 72 20 96 L42 92 Q34 66 38 40 Z" fill="${t.cl || t.c}" ${L}/>`));

    // ----- orejas detrás -----
    const inner = '#E8A79B';
    const ore = t.orejas;
    if (ore === 'paradas') g.push(espejo(`<path d="M28 44 L25 16 Q36 20 45 33 Z" fill="${t.o}" ${L}/>`), espejo(`<path d="M30 38 L28 22 Q35 25 40 33 Z" fill="${inner}" opacity=".8"/>`));
    if (ore === 'altas') g.push(espejo(`<path d="M30 42 L29 6 Q39 14 45 34 Z" fill="${t.o}" ${L}/>`), espejo(`<path d="M32 36 L31.5 14 Q37 19 41 33 Z" fill="${inner}" opacity=".55"/>`));
    if (ore === 'grandes') g.push(espejo(`<path d="M28 48 L10 14 Q34 14 45 34 Z" fill="${t.o}" ${L}/>`), espejo(`<path d="M28 41 L16 20 Q32 21 40 33 Z" fill="${inner}" opacity=".8"/>`));
    if (ore === 'murcielago') g.push(espejo(`<path d="M27 44 Q12 16 28 11 Q44 12 45 34 Z" fill="${t.o}" ${L}/>`), espejo(`<path d="M29 38 Q19 19 29 17 Q39 18 40 33 Z" fill="${inner}" opacity=".85"/>`));
    if (ore === 'semicaidas') g.push(espejo(`<path d="M27 42 L27 20 Q38 20 45 33 Z" fill="${t.o}" ${L}/>`));

    // ----- cabeza -----
    g.push(`<clipPath id="${id}"><ellipse cx="50" cy="${cy}" rx="${cab[0]}" ry="${cab[1]}"/></clipPath>`);
    g.push(`<ellipse cx="50" cy="${cy}" rx="${cab[0]}" ry="${cab[1]}" fill="${t.c}" ${L}/>`);

    // ----- marcas (recortadas a la cabeza) -----
    const m = [];
    const s = t.s;
    if (t.patron === 'silla') m.push(`<ellipse cx="50" cy="30" rx="30" ry="15" fill="${s}"/>`);
    if (t.patron === 'mascara') m.push(`<circle cx="40" cy="45" r="3.4" fill="${s}"/><circle cx="60" cy="45" r="3.4" fill="${s}"/><ellipse cx="37" cy="69" rx="8" ry="7" fill="${s}"/><ellipse cx="63" cy="69" rx="8" ry="7" fill="${s}"/>`);
    if (t.patron === 'antifaz') m.push(`<ellipse cx="50" cy="70" rx="25" ry="16" fill="${s}"/><ellipse cx="38" cy="53" rx="9" ry="7" fill="${s}"/><ellipse cx="62" cy="53" rx="9" ry="7" fill="${s}"/><circle cx="40" cy="43" r="3" fill="${s}"/><circle cx="60" cy="43" r="3" fill="${s}"/><path d="M45.5 26 L54.5 26 L52 58 L48 58 Z" fill="${t.c}"/>`);
    if (t.patron === 'blaze') m.push(`<path d="M47 26 L53 26 L57 60 L43 60 Z" fill="${s}"/>`);
    if (t.patron === 'urajiro') m.push(`<ellipse cx="37" cy="68" rx="11" ry="9" fill="${s}"/><ellipse cx="63" cy="68" rx="11" ry="9" fill="${s}"/><ellipse cx="40" cy="44" rx="3.6" ry="2.4" fill="${s}"/><ellipse cx="60" cy="44" rx="3.6" ry="2.4" fill="${s}"/>`);
    if (t.patron === 'manchas') [[34, 38, 3], [62, 34, 2.5], [70, 50, 3.2], [30, 56, 2.4], [56, 42, 1.8], [44, 33, 2], [68, 66, 2.2], [31, 70, 2]].forEach(([x, y, r]) => m.push(`<circle cx="${x}" cy="${y}" r="${r}" fill="${s}"/>`));
    if (t.patron === 'parches') m.push(`<ellipse cx="35" cy="44" rx="13" ry="13" fill="${s}"/><ellipse cx="65" cy="44" rx="13" ry="13" fill="${s}"/>`);
    if (t.patron === 'mitad') m.push(`<ellipse cx="50" cy="28" rx="30" ry="12" fill="${s}"/>`);
    if (m.length) g.push(`<g clip-path="url(#${id})">${m.join('')}</g>`);

    // ----- pelo encima -----
    if (t.pelo === 'rizado') {
      [[50, 30, 12], [38, 33, 9], [62, 33, 9], [44, 24, 8], [56, 24, 8], [50, 20, 7]].forEach(([x, y, r]) => g.push(`<circle cx="${x}" cy="${y}" r="${r}" fill="${t.c}" ${L}/>`));
    }
    if (t.cejasCafe) g.push(`<circle cx="40" cy="45" r="3" fill="${t.cejasCafe}"/><circle cx="60" cy="45" r="3" fill="${t.cejasCafe}"/><ellipse cx="34" cy="68" rx="5" ry="4" fill="${t.cejasCafe}"/><ellipse cx="66" cy="68" rx="5" ry="4" fill="${t.cejasCafe}"/>`);

    // ----- orejas delante -----
    if (ore === 'caidas') g.push(espejo(`<path d="M31 33 Q15 34 17 58 Q19 67 28 63 Q34 51 37 37 Z" fill="${t.o}" ${L}/>`));
    if (ore === 'largas') g.push(espejo(`<path d="M31 34 Q12 37 14 70 Q17 81 28 75 Q34 56 37 38 Z" fill="${t.o}" ${L}/>`));
    if (ore === 'pequenas') g.push(espejo(`<path d="M25 38 Q20 27 33 28 L39 35 Z" fill="${t.o}" ${L}/>`));
    if (ore === 'semicaidas') g.push(espejo(`<path d="M27 21 Q31 30 37 32 L30 35 Q26 28 27 21 Z" fill="${t.o}" ${L}/>`));
    if (t.orejaRizada && ore === 'largas') g.push(espejo(`<g fill="${t.o}" ${L}><circle cx="17" cy="58" r="4.5"/><circle cx="21" cy="68" r="4.5"/><circle cx="15" cy="48" r="4"/></g>`));
    if (t.pelo === 'rizado' && ore === 'caidas') g.push(espejo(`<g fill="${t.o}" ${L}><circle cx="20" cy="50" r="7"/><circle cx="22" cy="60" r="7"/><circle cx="27" cy="44" r="6"/></g>`));

    if (t.arrugas) g.push(`<path d="M42 37 q8 -4 16 0 M44 32 q6 -3 12 0" fill="none" stroke="rgba(40,25,15,.35)" stroke-width="1.5" stroke-linecap="round"/>`);
    if (t.cejas) g.push(`<path d="M33 45 q6 -6 12 -1 M55 44 q6 -5 12 1" fill="none" stroke="${t.cejas}" stroke-width="3.2" stroke-linecap="round"/>`);

    // ----- hocico -----
    const hz = hoc === 'chato' ? { y: 66, rx: 14, ry: 8.5 } : hoc === 'largo' ? { y: 69, rx: 11, ry: 12 } : { y: 68, rx: 13, ry: 10 };
    g.push(`<ellipse cx="${50 - hz.rx * 0.45}" cy="${hz.y}" rx="${hz.rx * 0.62}" ry="${hz.ry}" fill="${t.h}"/><ellipse cx="${50 + hz.rx * 0.45}" cy="${hz.y}" rx="${hz.rx * 0.62}" ry="${hz.ry}" fill="${t.h}"/>`);
    if (t.papada) g.push(`<path d="M34 72 Q50 88 66 72" fill="${t.h}" stroke="rgba(40,25,15,.18)"/>`);
    if (t.barba) g.push(`<path d="M37 67 Q36 86 50 88 Q64 86 63 67 Q50 74 37 67 Z" fill="${t.barba}" stroke="rgba(40,25,15,.15)"/>`);

    // nariz y boca
    const ny = hz.y - hz.ry + (hoc === 'chato' ? 3 : 4);
    g.push(`<ellipse cx="50" cy="${ny}" rx="${hoc === 'chato' ? 5 : 6}" ry="4" fill="#211816"/><ellipse cx="48" cy="${ny - 1.3}" rx="1.8" ry="1" fill="#fff" opacity=".5"/>`);
    if (t.lengua) g.push(`<path d="M46 ${ny + 9} Q46 ${ny + 16} 50 ${ny + 16} Q54 ${ny + 16} 54 ${ny + 9} Z" fill="#E86C7A"/>`);
    g.push(`<path d="M50 ${ny + 4} v3 M43.5 ${ny + 7} q3.25 3.4 6.5 0 q3.25 3.4 6.5 0" fill="none" stroke="#211816" stroke-width="1.6" stroke-linecap="round"/>`);

    // ojos
    const r = t.ojosGrandes ? 4.6 : 3.6;
    const ojo = t.ojosAzules ? '#4FA3D9' : '#211816';
    [40, 60].forEach(x => {
      g.push(`<circle cx="${x}" cy="51" r="${r}" fill="${ojo}"/>`);
      if (t.ojosAzules) g.push(`<circle cx="${x}" cy="51" r="${r * 0.45}" fill="#211816"/>`);
      g.push(`<circle cx="${x + 1.3}" cy="${49.6}" r="${r * 0.33}" fill="#fff"/>`);
      if (t.ojosTristes) g.push(`<path d="M${x - 5} ${47} q5 -3 10 0" fill="none" stroke="rgba(40,25,15,.4)" stroke-width="1.4"/>`);
    });

    // moño
    if (t.mono) g.push(`<g transform="translate(50 ${t.pelo === 'largo' ? 31 : 29})"><path d="M0 0 L-9 -6 L-9 6 Z M0 0 L9 -6 L9 6 Z" fill="${t.mono}"/><circle r="2.6" fill="${t.mono}"/></g>`);

    return `<svg viewBox="0 0 100 100" class="perro" role="img" aria-hidden="true">${g.join('')}</svg>`;
  }

  // API pública del módulo
  window.Perros = {
    RAZAS,
    detectarRaza,
    // r = raza de la API. Usa r.dibujo; si no, la detecta por el nombre; si no, genérico
    claveDe: r => (r.dibujo && RAZAS[r.dibujo] ? r.dibujo : detectarRaza(r.nombre)),
    svg: r => {
      const k = window.Perros.claveDe(r);
      return svgPerro(k ? RAZAS[k].t : generico(r.nombre));
    },
    svgClave: k => svgPerro(RAZAS[k].t),
  };
})();
