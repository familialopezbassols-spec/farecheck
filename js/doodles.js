/*
 * Small line drawings of what each place is known for, dotted around the page. All drawn for Farecheck.
 * Canvas 32 x 32. PLACES lists the drawings for a city; a city without its own list uses its country's.
 */
{
  const c = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}"/>`, p = d => `<path d="${d}"/>`;
  const y = s => `<g class="y">${s}</g>`; // the touch of yellow
  const wheels = (a, b, h, r) => `<g class="w">${c(a, h, r)}${c(b, h, r)}</g>`;
  const ART = {
    eiffel: p('M16 2.500V6M16 6c-.5 8.500-3 15.500-8.500 23M16 6c.5 8.500 3 15.500 8.500 23M13 17.500h6M10.800 23h10.400M12 29c.4-3 1.800-4.500 4-4.500s3.600 1.500 4 4.500M7.500 29H12M20 29h4.500'),
    arc: p('M5 28V8.500h22V28h-6v-9a5 5 0 0 0-10 0v9zM3.500 8.500h25M7 5h18v3.500M7 5v3.500M5 12.500h22'),
    baguette: y(p('M5 26.500c-2-2-1.300-4.500.8-6.600L19.500 6.500C22 4.200 25 3.500 26.800 5.300s1.100 4.800-1.200 7.300L12.200 26C10 28 7 28.500 5 26.500z')) + p('M10 17l4 4M14.500 12.700l4 4M19 8.500l4 4'),
    croissant: y(p('M3.500 22.500C3 13.500 8.500 7.500 16 7.500s13 6 12.500 15c-2.500 1.300-5 .3-6-2.500-1-2.500-3-4-6.500-4s-5.500 1.500-6.500 4c-1 2.800-3.500 3.800-6 2.500z')) + p('M12.500 8.200l.8 8.200M19.500 8.200l-.8 8.200M6.500 13l4.500 5M25.500 13l-4.500 5'),
    wine: y(p('M9.500 10h13c.2 4.500-2.300 7.500-6.500 7.500S9.300 14.500 9.500 10z')) + p('M10.500 3.500h11c2 8.500 0 14-5.500 14s-7.500-5.500-5.500-14zM16 17.500V28M11 28.500h10'),
    pizza: y(p('M6.200 11.500c6.300-3 13.300-3 19.600 0L16 29z')) + p('M4.500 8.500c7.300-4 15.700-4 23 0L25.800 11.500c-6.300-3-13.300-3-19.600 0z') + c(13.500, 14.500, 1.500) + c(18.800, 16, 1.500) + c(15.500, 20.500, 1.500),
    gelato: y(p('M9.500 13.500a6.500 6.500 0 1 1 13 0z')) + p('M8 13.500h16M10 13.500L16 30l6-16.500M12 19l6.500 4M20 19l-5.800 5.500'),
    coffee: p('M6 12.500h15.500v6.500a7 7 0 0 1-7 7H13a7 7 0 0 1-7-7zM21.500 14.500h2a3 3 0 0 1 0 6.500h-2.300M4.500 29H23M11 9c-1.300-2 1.300-3 0-5.500M16 9c-1.300-2 1.300-3 0-5.500'),
    taco: y(p('M3.500 23.500a12.500 12.500 0 0 1 25 0z')) + p('M7.500 14.300C7 11.500 9.500 11 10 9.500c1.800.3 2.500-2.300 4.500-1.800C16.500 6 18 8 20 8c1.500.3 1.500 2 3.300 2.500 1.700 1 .7 2.500 1.700 4M10.500 19.500h.1M15 17h.1M19.500 20h.1'),
    cactus: p('M13 28.500V7.500a3 3 0 0 1 6 0v21M13 21h-3.500A3 3 0 0 1 6.500 18v-4.500M19 17.500h3.500a3 3 0 0 0 3-3V10M8 28.500h16M16 11v2M16 17v2'),
    sombrero: y(p('M10.300 20c0-7.500 2.700-12 5.700-12s5.700 4.500 5.700 12')) + p('M3 19.500c1.500-1.500 4 1.500 7.300.5 0-7.500 2.700-12 5.700-12s5.700 4.500 5.700 12c3.300 1 5.800-2 7.300-.5-3.500 7-22.500 7-26 0zM10.700 16c3.500 1.600 7 1.600 10.600 0'),
    fan: y(p('M16 26.500L4 13.500a17.500 17.500 0 0 1 24 0z')) + p('M16 26.500L9.700 10M16 26.500V8.500M16 26.500L22.300 10M7.500 17a13 13 0 0 1 17 0'),
    guitar: p('M18.500 13.500L27 5M25 3.500L28.500 7M18.500 13.500c-2.300-2-5-1.300-6 .8-.8 1.700-2.800 1-4.800 2.900-3 2.900-2.700 6.800-.4 9.100s6.200 2.600 9.100-.4c1.900-2 1.200-4 2.900-4.800 2.100-1 2.800-3.700.8-6z') + c(13.500, 18.700, 2.100),
    paella: y(p('M5.500 15h21c0 5-4.500 8.500-10.500 8.500S5.500 20 5.500 15z')) + p('M2.500 15h27M9.500 12c.7-2.500 3.800-2.500 4.500 0M18 12c.7-2.500 3.800-2.500 4.500 0M13.500 8.500c.8-2.300 3.700-2.300 4.500 0'),
    tram: y(p('M7.500 9.500h17v7h-17z')) + p('M7.500 9.500h17v14h-17zM7.500 16.500h17M13.200 9.500v7M18.800 9.500v7M12 9.500V6h8M16 6V3M5 28.500h22M11 23.500l-1.500 5M21 23.500l1.500 5M15 20h2'),
    fish: p('M3.500 16c5-7 14-7 20 0-6 7-15 7-20 0zM23.500 16l5.500-5v10zM12 11.500c2 2.500 2 6.500 0 9M7.800 14.800h.1'),
    tart: y(p('M6 14c0-3 4-5 10-5s10 2 10 5z')) + p('M5 14h22l-3.500 11.500h-15zM11.500 14l1.200 11.500M20.500 14l-1.200 11.500M16 14v11.500'),
    beer: y(p('M8 12h12.500v16H8z')) + p('M8 11h12.500v17H8zM20.500 14.500h3a3 3 0 0 1 3 3V21a3 3 0 0 1-3 3h-3M8 11.500c-2.700-.8-2.200-5 .8-5 1-2.500 4.700-2.500 5.700-.3 2.800-1.800 7 .3 6 5.300M12.200 16v7.500M16.300 16v7.500'),
    pretzel: p('M12 21.500c5-4 8.500-7.500 9-11.500.4-3-3.500-4.500-5-1.500-1.500-3-5.400-1.500-5 1.500.5 4 4 7.500 9 11.500M10.500 9C5.500 7.500 3 12 4.500 17c1.500 5.500 6.500 9 11.500 9s10-3.500 11.500-9C29 12 26.500 7.500 21.500 9M9 23.500l3-2M23 23.500l-3-2'),
    windmill: p('M12.500 15.500L10.500 28.500h11l-2-13M14.500 28.500v-4h3v4M16 11.500L6.500 4M16 11.500L25.500 4M16 11.500L7.500 20M16 11.500l8.500 8.500M9.500 3L6.500 4l-.5 3.500M22.500 3l3 1 .5 3.500') + y(c(16, 11.500, 1.800)),
    tulip: y(p('M10.500 5.500c-.8 8 1 11 5.500 11s6.300-3 5.500-11L18.700 9 16 4.500 13.300 9z')) + p('M16 16.500V29M16 27c-4.500.3-7-2.500-7-7 4 0 6.500 2.500 7 7zM16 27c4.500.3 7-2.500 7-7-4 0-6.500 2.500-7 7z'),
    cheese: y(p('M4 18.500h24V26H4z')) + p('M4 18.500L20.500 8c4.500 1.500 7.500 5.500 7.500 10.500V26H4zM4 18.500h24') + c(11, 22.300, 1.500) + c(20, 21.800, 1.900),
    bike: c(8, 21, 5) + c(24, 21, 5) + p('M8 21l4.500-9.500H21L24 21M12.500 11.500L17 21H8M17 21l4-9.500M10.500 9h4M21 11.500L20 7.500h3'),
    bus: y(p('M6 5.500h20v5.500H6z')) + p('M6 5.500h20V25H6zM6 11h20M6 17h20M12.700 5.500V11M19.300 5.500V11M12.700 17v-6M19.300 17v-6') + wheels(11, 21, 25.500, 2.200),
    umbrella: y(p('M3.500 16.500a12.500 12.500 0 0 1 25 0z')) + p('M16 4V2.500M16 16.500V26a3 3 0 0 1-6 0M11 16.500c0-6 2-10 5-12.500 3 2.500 5 6.500 5 12.500'),
    apple: p('M16 10.500c-3.300-2.300-10-1.200-10 7 0 6 4 11 7 11 1.300 0 2-.7 3-.7s1.700.7 3 .7c3 0 7-5 7-11 0-8.200-6.700-9.300-10-7zM16 10.500c0-3 .8-5 3.500-7'),
    cab: y(p('M3 21.500v-4.500l4.500-1.500L11.500 10h9.500l4 5.500 4 1.500v4.500z')) + p('M3 21.500v-4.500l4.500-1.500L11.500 10h9.500l4 5.500 4 1.500v4.500zM7.500 15.500H25M16.200 10v5.500M14 10V7.200h4.500V10') + wheels(9, 23, 21.500, 2.700),
    palm: p('M17.500 28.500c.3-7-.8-12-3.500-16.500M14 12c-4.500-3.500-8.500-2.500-10.500 2 4-.8 7-1.200 10.500-2zM14 12c-.5-5.500-4-8-8.500-7.500C8 7 11 9.500 14 12zM14 12c1.500-5.500 5.500-7.500 9.500-6C21 8 17.500 10 14 12zM14 12c5.500-.8 9.500 1.500 10.500 6-3.500-2-6.500-4-10.500-6zM9.500 28.500h15'),
    sun: y(c(16, 16, 5.500)) + p('M16 4v3M16 25v3M4 16h3M25 16h3M7.500 7.500l2.200 2.200M22.300 22.300l2.200 2.200M24.500 7.500l-2.200 2.200M9.700 22.300l-2.200 2.200'),
    surf: y(p('M8.500 28C4 19 10.500 6 23.500 4c1.500 12-5 23-15 24z')) + p('M8.500 28L23.500 4M3 28.500h11'),
    hotdog: y(p('M5 14a3.500 3.500 0 0 1 3.500-3.500h15a3.500 3.500 0 0 1 0 7h-15A3.500 3.500 0 0 1 5 14z')) + p('M3.500 16.500c0 5 3.500 7.500 7 7.500h11c3.500 0 7-2.500 7-7.500M8.500 14c1.800-2.300 3 2.300 5 0s3 2.300 5 0 3 2.300 5 0'),
    burger: p('M5 14.500C5 9.500 10 6.500 16 6.500s11 3 11 8zM4 18.500c2 0 2 1.500 4 1.500s2-1.500 4-1.500 2 1.500 4 1.500 2-1.500 4-1.500 2 1.500 4 1.500 2-1.500 4-1.500M5.500 23.500h21c0 2.500-1.500 4-4 4h-13c-2.500 0-4-1.500-4-4zM12 10.500h.1M17 9.500h.1M21 11.500h.1'),
    baseball: c(16, 16, 11.500) + p('M8.500 7.500c4.500 5 4.500 12 0 17M23.500 7.500c-4.500 5-4.500 12 0 17M10 12l2.500-.8M10 20l2.500.8M22 12l-2.500-.8M22 20l-2.500.8'),
    blossom: [0, 72, 144, 216, 288].map(a => `<path d="M16 15c-4-3-4-8-1.500-10.500L16 6l1.500-1.500C20 7 20 12 16 15z" transform="rotate(${a} 16 16)"/>`).join('') + y(c(16, 16, 2)),
    clover: c(16, 9, 4.700) + c(10, 17, 4.700) + c(22, 17, 4.700) + p('M16 16c0 5 .8 9 4 12.500'),
    harp: y(p('M9 5v21')) + p('M9 5c6-1 9 5 15.500 3.500C24 18 17 25 9 26zM12.500 5.500v19M16 7.500V22M19.500 8.800v9.500M9 26l-1.500 2.500h6'),
    boat: y(p('M15.500 5c6 3.500 9 9 10 14.500h-10z')) + p('M15.500 3v20M15.500 5c6 3.500 9 9 10 14.500h-10M12.500 9.500c-3.500 3-5.500 6.500-6 10h6zM4 23h24c-1 3.500-3 5.500-6 5.500H10c-3 0-5-2-6-5.500z'),
    peaks: p('M2 26.500L12 8.500l6 10.500 3.500-5.500L30 26.500zM8.500 14.800l3.500 2.700 3.300-3'),
    choc: p('M6 6h20v20H6zM6 12.700h20M6 19.300h20M12.700 6v20M19.300 6v20') + y(p('M6 6h6.700v6.700H6z')),
    fries: y(p('M10.500 15V6.500h3V16M13.500 8V3.500H18V16M18 6.500h3.500V15')) + p('M10.500 15V6.500h3V16M13.500 8V3.500H18V16M18 6.500h3.500V15M7.500 13.500L9.500 28.500h13l2-15c-4.500 3.500-12.500 3.500-17 0z'),
    watch: c(16, 16, 7) + p('M16 12v4l3 2M12 10l1-6.500h6l1 6.500M12 22l1 6.500h6l1-6.500'),
    cake: y(p('M5 19h22v3H5z')) + p('M5 14.500L20 7.500c4 1 7 3.500 7 7V26H5zM5 14.500h22M5 19h22M5 22h22'),
    notes: p('M12 23.500V8l13-3v15.500M12 12.500l13-3') + y(c(9, 23.500, 3) + c(22, 20.500, 3)) ,
    olive: p('M5 27C13 23 21 15 26.500 5M11.500 23c-4-1-5.500-4.500-4.500-8 3.500 1.500 5.300 4.500 4.500 8zM18 17c-3.300-2-4.300-5.500-2.500-8.700 3 2.200 4 5.500 2.500 8.700zM13.500 21.500c2 3.300 5.500 4.500 8.700 2.500-2.200-3-5.500-4-8.700-2.500zM20 15c2.800 2 6 1.800 8.500-.8-3-2-6.300-1.800-8.500.8z'),
    column: p('M8 4.500h16V8H8zM10.500 8v17M14.200 8v17M17.800 8v17M21.500 8v17M7.500 25h17v3.500h-17z'),
    dumpling: y(p('M3.500 20.500C4 13 9 8.500 16 8.500S28 13 28.500 20.500c-2 2.500-4 .5-6.200 2.500-2 1.800-4.300.5-6.300 1-2 -.5-4.300.8-6.300-1-2.200-2-4.200 0-6.200-2.500z')) + p('M7.500 19c4-3.500 13-3.500 17 0M11 12.500l1 1.500M16 11v2M21 12.500l-1 1.500'),
    pepper: y(p('M20 9.500c4.500 1.500 6.500 6 4.500 10.500C22 26 14 29 6 28c6.500-2.300 9-6.500 9-11.500 0-4 1.500-7 5-7z')) + p('M16.500 11c1-2 5.500-2.500 7.500 0M20 9.500c-.3-2.500.8-4.500 3-6'),
    pine: p('M16 3.500l6 8h-3l5 6.500h-3.500l5 6.500h-19l5-6.500H8L13 11.500h-3zM16 24.500V29'),
    bun: y(c(16, 16, 11.500)) + p('M27.500 16c0 5-3.500 8-7.500 8s-7.500-3-7.500-7.200c0-3.300 2.300-5.300 5-5.300 2.500 0 4.300 1.800 4.300 4s-1.500 3.300-3 3.300'),
    flower: [0, 45, 90, 135, 180, 225, 270, 315].map(a => `<path class="fill" d="M16 9.500c-2-2.500-1.300-5 0-6.500 1.300 1.500 2 4 0 6.500z" transform="rotate(${a} 16 13)"/>`).join('') + y(c(16, 13, 3.300)) + p('M16 21.500V30M16 28c-3.500 0-5-1.500-5.500-4M16 28c3.500 0 5-1.500 5.500-4'),
    castle: p('M5.500 28.500V9.500h4v3h3v-3h7v3h3v-3h4v19zM13 28.500V23a3 3 0 0 1 6 0v5.500M9.500 17v2.500M22.500 17v2.500M16 9.500V3.500') + y(p('M16 3.500l5 1.700-5 1.800z')),
    hat: y(p('M9 20.500c0-6 .8-12 3.300-12 1.700 0 2.200 1.500 3.700 1.500s2-1.500 3.700-1.500c2.500 0 3.300 6 3.300 12z')) + p('M2.500 18c2 3 4.500 2.500 6.500 2.500h14c2 0 4.500.5 6.500-2.500 0 4.500-5 7-13.500 7S2.500 22.500 2.500 18zM9.200 17h13.600')
  };
  const PLACES = {
    madrid: 'fan guitar paella wine', barcelona: 'sun boat paella gelato', lisbon: 'tram tart fish sun', berlin: 'beer pretzel bike tram', munich: 'pretzel beer peaks castle', hamburg: 'boat fish coffee umbrella', frankfurt: 'apple pretzel beer tram',
    paris: 'eiffel baguette arc croissant wine', rome: 'pizza gelato column coffee', milan: 'coffee tram pizza notes', vienna: 'cake notes coffee tram', brussels: 'fries choc beer bike', amsterdam: 'bike tulip windmill cheese', dublin: 'clover harp beer umbrella',
    london: 'bus umbrella coffee cab castle', warsaw: 'dumpling notes tram castle', prague: 'beer castle tram notes', budapest: 'pepper tram cake boat', athens: 'column olive sun boat', geneva: 'watch peaks choc boat', zurich: 'choc peaks watch tram',
    copenhagen: 'bike bun boat fish', stockholm: 'bun boat pine coffee', oslo: 'boat pine fish peaks', helsinki: 'pine tram coffee bun',
    newyork: 'cab apple hotdog pizza baseball', losangeles: 'palm surf sun burger', chicago: 'hotdog pizza notes baseball', sanfrancisco: 'tram boat peaks sun', boston: 'baseball boat fish coffee', washington: 'blossom column hotdog flower', miami: 'palm sun boat gelato',
    mexicocity: 'taco cactus sombrero pepper', guadalajara: 'guitar sombrero taco cactus', monterrey: 'peaks taco cactus sun',
    al: 'peaks olive sun coffee', ad: 'peaks pine castle sun', at: 'peaks cake notes coffee', be: 'fries choc beer bike', ba: 'coffee peaks castle tram', bg: 'flower peaks castle sun', hr: 'boat sun fish olive', cy: 'sun olive boat column', cz: 'beer castle notes tram',
    dk: 'bike bun boat fish', ee: 'castle pine boat coffee', fi: 'pine coffee bun fish', fr: 'croissant wine baguette cheese', de: 'pretzel beer castle bike', gr: 'olive column boat sun', hu: 'pepper cake wine notes', is: 'peaks fish boat coffee', ie: 'clover harp beer umbrella', it: 'pizza coffee gelato wine',
    xk: 'coffee peaks pepper sun', lv: 'pine boat castle notes', li: 'peaks castle watch pine', lt: 'castle dumpling pine boat', lu: 'castle wine bike cake', mt: 'boat sun fish castle', md: 'wine flower castle dumpling', mc: 'boat sun palm castle', me: 'peaks boat sun castle', nl: 'tulip bike cheese windmill',
    mk: 'peaks pepper sun wine', no: 'boat fish pine peaks', pl: 'dumpling castle notes pine', pt: 'tart fish tram sun', ro: 'castle peaks wine flower', sm: 'castle peaks wine gelato', rs: 'pepper coffee castle boat', sk: 'castle peaks pine beer', si: 'peaks cake castle bike', es: 'fan guitar paella sun', se: 'bun pine boat coffee', ch: 'choc watch peaks cheese',
    ua: 'flower dumpling castle notes', gb: 'coffee umbrella bus castle', us: 'burger baseball palm hat', mx: 'cactus taco guitar sombrero'
  };
  const draw = name => `<svg class="doodle" viewBox="0 0 32 32" aria-hidden="true">${ART[name]}</svg>`;
  /** The drawings for a CITIES key, best known first. */
  window.doodlesFor = key => (PLACES[key] || PLACES[CITIES[key].cc]).split(' ').map(draw);
  window.CAB = draw('cab').replace('doodle', 'doodle cab');
  // Start and arrival pins, the same on the map and beside the address boxes.
  window.PINS = {
    pickup: '<svg viewBox="0 0 38 47" aria-hidden="true"><path d="M19 46C14 36 2.500 30 2.500 18.500a16.500 16.500 0 0 1 33 0C35.500 30 24 36 19 46z" fill="#ffcc00" stroke="#15171a" stroke-width="2.500" stroke-linejoin="round"/><circle cx="19" cy="18.500" r="5.500" fill="#fff" stroke="#15171a" stroke-width="3"/></svg>',
    dropoff: '<svg viewBox="0 0 38 47" aria-hidden="true"><path d="M19 46C14 36 2.500 30 2.500 18.500a16.500 16.500 0 0 1 33 0C35.500 30 24 36 19 46z" fill="#15171a" stroke="#fff" stroke-width="2.500" stroke-linejoin="round"/><path d="M14.500 27.500v-17" fill="none" stroke="#fff" stroke-width="2.500" stroke-linecap="round"/><path d="M15.500 10.500h11.500l-3 4 3 4H15.500z" fill="#ffcc00"/></svg>'
  };
  window.PIN_NAMES = { pickup: 'Start', dropoff: 'Arrival' };
  /** The same, for the row the taxi drives past, so without a second taxi. */
  window.streetFor = key => (PLACES[key] || PLACES[CITIES[key].cc]).split(' ').filter(n => n !== 'cab').map(draw);
  window.DOODLES = { ART, PLACES, draw };
  // The logo: a trip drawn as a tick, from a start ring to an arrival pin. scripts/make-art.js makes the app icons from it.
  window.LOGO = '<rect width="32" height="32" rx="8.500" fill="#ffcc00"/><g fill="none" stroke="#15171a" stroke-width="3.200" stroke-linecap="round" stroke-linejoin="round"><circle cx="7.900" cy="17.200" r="2.300" stroke-width="2.600"/><path d="M10 19.500l4 4.600 7.300-7.100"/></g><path d="M22.200 5a5.300 5.300 0 0 1 5.300 5.300c0 3.200-3 5.400-5.300 8.200-2.300-2.800-5.300-5-5.300-8.200A5.300 5.300 0 0 1 22.200 5z" fill="#15171a"/><circle cx="22.200" cy="10.300" r="1.900" fill="#ffcc00"/>';
}
