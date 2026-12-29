/*
 * Kinds of car, and what each company says about safety.
 *
 *  - RIDE_TYPES are the choices above the ride prices.
 *  - VARIANTS adds the matching rides (Uber Comfort, Lyft XL...) to every city that has the company.
 *    Nobody publishes these prices, so each is the company's ordinary price times a typical
 *    difference, and is tagged "Estimate". Rider price reports then correct them one by one.
 *  - SAFETY lists only features the company or the press has described. No scores are invented:
 *    stars come from riders and nobody else.
 */
window.RIDE_TYPES = {
  all:     { name: 'All cars', note: '' },
  fast:    { name: 'Fast', note: 'Every car uses the same roads, so what changes is how long you wait. Type in the minutes each app shows, then sort by fastest pickup.' },
  comfort: { name: 'Comfort', note: 'Newer cars with more legroom. They usually cost about 20% more.' },
  van:     { name: 'Big van', note: 'For 5 or 6 people, or lots of luggage. Check the number of seats in the app before you book.' },
  luxury:  { name: 'Luxury', note: 'High-end cars. They often cost about double.' }
};

{
  // Typical price next to the company's ordinary car. Comfort was 13-24% dearer in US and Mexico City
  // price tests, XL 30-63%, Black about 95%, and Lyft's quick pickup about 29% in one rider's example.
  const K = { fast: 1.25, comfort: 1.2, van: 1.5, luxury: 2 };
  const US = c => c.cc === 'us', CDMX = c => c === CITIES.mexicocity;
  // provider: [[type, id, name, where (default: everywhere the company has ordinary cars), price factor]]
  const VARIANTS = {
    uber: [['fast', 'uberpriority', 'UberX Priority', US], ['comfort', 'ubercomfort', 'Uber Comfort'], ['van', 'uberxl', 'UberXL'],
      ['luxury', 'uberblack', 'Uber Black', c => US(c) || c.cc === 'mx'], ['luxury', 'uberexec', 'Uber Black or Exec', c => !US(c) && c.cc !== 'mx']],
    bolt: [['comfort', 'boltcomfort', 'Bolt Comfort'], ['van', 'boltxl', 'Bolt XL or Van'], ['luxury', 'boltpremium', 'Bolt Premium']],
    lyft: [['fast', 'lyftpriority', 'Lyft Priority Pickup'], ['comfort', 'lyftcomfort', 'Lyft Extra Comfort'], ['van', 'lyftxl', 'Lyft XL'], ['luxury', 'lyftblack', 'Lyft Black']],
    cabify: [['comfort', 'cabifycomfort', 'Cabify Extra Comfort'], ['van', 'cabifygroup', 'Cabify Group']],
    didi: [['comfort', 'didicomfort', 'DiDi Comfort'], ['luxury', 'didipremier', 'DiDi Premier', CDMX, 1.5], ['van', 'didipremierxl', 'DiDi Premier XL', CDMX, 1.9]]
  };
  const times = (p, k) => {
    const out = { ...p };
    for (const f of ['base', 'perKm', 'perMin', 'minimum', 'booking']) if (out[f]) out[f] *= k;
    if (out.steps) out.steps = out.steps.map(([km, r]) => [km, r * k]);
    if (out.night) out.night = times(out.night, k);
    return out;
  };

  for (const c of Object.values(CITIES)) {
    for (const p of c.products) if (/comfort$/.test(p.id)) p.type = 'comfort'; // cities that list their own
    for (const p of c.products.filter(x => !x.type)) {
      const add = (type, id, name, k) => {
        if (!c.products.some(x => x.id === id)) c.products.push({ ...times(p, k), id, name, type, rates: 'sample' });
      };
      if (p.surge) for (const [type, id, name, where, k] of VARIANTS[p.provider] || []) { if (!where || where(c)) add(type, id, name, k || K[type]); }
      else if (p.id === 'taxi' || p.id === 'freenowtaxi') add('van', p.id + 'van', p.provider === 'taxi' ? 'Large local taxi' : 'FREENOW large taxi', 1.2);
    }
  }
  /** The rides to show for a choice. "fast" is the quick-pickup rides plus every ordinary car; "all" leaves those out, as they are the same cars. */
  window.ridesOfType = (city, type) => city.products.filter(p => type === 'all' ? p.type !== 'fast' : p.type === type || (type === 'fast' && !p.type));
  window.seatsOf = p => p.type === 'van' ? 6 : 4;
  // For "sort by comfort": the kind of car first, riders' stars second.
  window.comfortOf = p => ({ luxury: 3, comfort: 2, van: 1 })[p.type] || 0;
}

// Our own car drawings and colours, one colour per company. They are not the companies' logos or brand
// colours: using those needs each company's written permission.
{
  const COLOURS = { uber: '#2f6fe0', bolt: '#e08a00', cabify: '#0e9488', freenow: '#5b57d9', didi: '#7a4fd0', lyft: '#0a8fb5', taxi: '#3b444b' };
  const wheels = (a, b) => `<g fill="#fff" stroke="var(--b)" stroke-width="2"><circle cx="${a}" cy="22.5" r="3.6"/><circle cx="${b}" cy="22.5" r="3.6"/></g>`;
  const glass = d => `<path fill="var(--b)" d="${d}"/>`, body = d => `<path fill="#fff" d="${d}"/>`;
  const CAR = body('M2.500 21v-3.500q0-2 2-2.500l4-.8 3.400-4Q13 9 14.800 9h4.700q1.700 0 2.800 1.300l3.200 3.900 2.200.6q1.800.500 1.800 2.400V21q0 1.500-1.500 1.500H4q-1.500 0-1.500-1.500z')
    + glass('M11.300 14.300l2.300-2.700q.5-.6 1.300-.6h1.300v3.300zM17.700 11h1.700q.8 0 1.300.6l2.200 2.700h-5.200z') + wheels(9, 23);
  const VAN = body('M2.500 20.500V9.800Q2.500 8 4.300 8h15.500q1.500 0 2.400 1.200l3.800 5 2 .7q1.500.500 1.500 2.100v3.500q0 2-2 2h-23q-2 0-2-2z')
    + glass('M5 10.500h4.500v4H5zM11.500 10.500H16v4h-4.500zM18 10.500h1.300q.6 0 1 .5l2.600 3.500H18z') + wheels(9, 23);
  const PRIME = body('M1.500 21v-2.500q0-2 2-2.400l6-1.100 3-2.800q1.200-1.200 3-1.200h4.200q1.700 0 2.800 1l3.300 3 3 .7q1.700.400 1.700 2.200V21q0 1.500-1.500 1.500H3Q1.500 22.500 1.500 21z')
    + glass('M12.300 15.200l1.700-1.500q.6-.6 1.500-.6h1.200v2.100zM18.200 13.100h1.300q.9 0 1.500.6l1.600 1.500h-4.400z') + wheels(8.500, 23.500);
  const star = (x, y, r) => `<path fill="#ffe27a" d="M${x} ${y - r}l${r * .3} ${r * .7} ${r * .7} ${r * .3}-${r * .7} ${r * .3}-${r * .3} ${r * .7}-${r * .3}-${r * .7}-${r * .7}-${r * .3} ${r * .7}-${r * .3}z"/>`;
  window.rideIcon = p => {
    const art = p.type === 'van' ? VAN : p.type === 'luxury' ? PRIME + star(9, 7.5, 4) + star(16, 5.5, 3) + star(23, 7.5, 4)
      : CAR + (p.type === 'comfort' ? star(7, 8, 4.5) : p.type === 'fast' ? '<path fill="#ffe27a" d="M8.500 2.500 3.500 9h3l-1 4.500 5-6.500h-3z"/>' : '');
    const light = p.surge ? '' : `<rect x="${p.type === 'van' ? 9 : 14}" y="${p.type === 'van' ? 4.5 : 5.5}" width="6" height="2.800" rx="1.200" fill="#8ff0a4"/>`; // a metered taxi's green light
    return `<span class="badge" style="--b:${COLOURS[p.provider] || COLOURS.taxi}" aria-hidden="true"><svg viewBox="0 0 32 32" width="38" height="38">${art}${light}</svg></span>`;
  };
}

window.SAFETY = {
  uber: {
    features: ['Share your trip live with people you trust', 'Emergency button in the app', 'A PIN, so you only get into the right car (you switch it on)', 'Criminal record check before a driver\u2019s first trip'],
    link: cc => `https://www.uber.com/${cc}/en/ride/safety/`, source: 'Uber\u2019s safety page' },
  bolt: {
    features: ['Share your trip and choose a trusted contact', 'Emergency button in the app', 'A pickup code, so you only get into the right car', 'Sound recording of the trip, in some countries'],
    link: () => 'https://bolt.eu/rides/safety', source: 'Bolt\u2019s safety page' },
  lyft: {
    features: ['Share your location with people you trust', 'Emergency help from ADT by call, text or silent alert', 'A PIN, in some cities', 'Sound recording of the trip', 'Background check before a driver can start'],
    link: () => 'https://www.lyft.com/rider/safety', source: 'Lyft\u2019s safety page' },
  freenow: {
    features: ['Share your live location with friends and family', 'Driver\u2019s name, photo and car shown before pickup', 'Driver\u2019s identity checked when they sign up'],
    link: () => 'https://www.free-now.com/safety/', source: 'FREENOW\u2019s safety page' },
  cabify: {
    features: ['Share your trip with your contacts', 'Emergency button that calls Cabify or the emergency services'],
    link: () => 'https://www.marketingdirecto.com/marketing-general/tecnologia-cabify-cuida-comunidad', source: 'a news article, in Spanish' },
  didi: {
    features: ['Share your trip with people you trust', 'Emergency button in the app', 'A 4-digit PIN (you switch it on)', 'Sound recording of the trip', 'Face check for drivers'],
    link: () => 'https://dplnews.com/didi-refuerza-seguridad-con-ia-conexion-911/', source: 'a news article, in Spanish' },
  taxi: {
    features: ['No app, so there is no trip sharing or emergency button', 'Use a marked taxi with a licence number, from a rank or a firm you trust', 'Send a friend the licence number before you leave'] }
};

/*
 * Real models for each kind of ride, for US, Mexico (mx) and Europe (eu). Only cars that a source names: the companies'
 * own lists where they could be found, else a guide. Lists change by city, and the car that comes is the driver's own.
 */
{
  const UBER_US = ['Uber\u2019s list', 'https://www.uber.com/us/en/ride/uberblack/'], UBER_MX = ['Uber Mexico\u2019s list', 'https://www.uber.com/mx/es/blog/conoce-los-vehiculos-y-requisitos-para-conducir-en-modalidades-distintas-a-uberx/'],
    BOLT = ['Bolt\u2019s list for Spain', 'https://bolt.eu/en/support/articles/4406034003346/'], CABIFY = ['Cabify\u2019s list for Spain', 'https://cabifypartners.zendesk.com/hc/es/articles/360016495899--Cu%C3%A1les-son-los-veh%C3%ADculos-autorizados-Espa%C3%B1a'],
    GUIDE = ['a guide for drivers', 'https://www.cargurus.com/Cars/articles/best-cars-for-rideshare-drivers'],
    TAXIS = ['taxi registrations in Europe', 'https://www.statista.com/statistics/1407181/europe-leading-taxi-models/'],
    US_X = [['Toyota Camry', 'Toyota Prius'], GUIDE], EU_TAXI = [['Mercedes E-Class', '\u0160koda Superb'], TAXIS];
  const CARS = {
    us: {
      uberx: US_X, uberpriority: US_X, lyft: US_X, lyftpriority: US_X,
      ubercomfort: [['Toyota Camry', 'Honda Accord'], ['a guide for drivers', 'https://gridwise.io/blog/what-is-uber-comfort']],
      uberxl: [['Toyota Highlander', 'Honda Pilot'], ['Uber\u2019s list', 'https://www.uber.com/global/en/eligible-vehicles/']],
      uberblack: [['BMW 5 Series', 'Mercedes E-Class', 'Audi A6', 'Cadillac Lyriq'], UBER_US],
      lyftxl: [['Toyota Sienna', 'Honda Odyssey', 'Chrysler Pacifica'], ['a guide for drivers', 'https://www.ridesharingdriver.com/lyft-vehicle-requirements-drive-for-lyft-with-these-cars/']],
      lyftblack: [['Tesla Model S', 'Tesla Model X'], ['a guide for drivers', 'https://getridewise.com/blog/lyft-black-car-list-2026']]
    },
    mx: {
      uberx: [['Nissan Versa', 'Chevrolet Aveo'], ['a guide for drivers', 'https://umanager.com.mx/paginas/listautos.html']],
      ubercomfort: [['Nissan Sentra', 'Toyota Corolla', 'Toyota Camry'], UBER_MX],
      uberxl: [['Chevrolet Suburban', 'Chevrolet Tahoe', 'Chevrolet Traverse'], UBER_MX],
      uberblack: [['Audi A3', 'Buick Envision'], ['Uber\u2019s Mexico City airport page', 'https://www.uber.com/global/en/r/airports/mex/car-service/']],
      didi: [['Nissan Versa', 'Nissan March'], ['a guide for drivers', 'https://tramitesypermisos.org/requisitos-registrarse-didi-mexico/']],
      didipremier: [['Aion ES', 'JAC E J7'], ['a news article', 'https://www.xataka.com.mx/automovil/didi-quiere-ofrecer-experiencia-premium-mexico-su-apuesta-nueva-modalidad-autos-electricos'], 'Electric'],
      taxi: [['Nissan Versa', 'Chevrolet Aveo'], ['a 2016 look at cars in Mexico', 'https://www.curbsideclassic.com/cc-global/cc-global-the-mexican-carscape-in-2016-part-i-the-newer-metal/']]
    },
    eu: {
      uberx: [['Toyota Prius'], ['a guide for UK drivers', 'https://inshur.com/blog/best-cars-for-uber-uk/']],
      ubercomfort: [['\u0160koda Octavia', 'Ford Galaxy', 'Hyundai Tucson'], ['a guide for UK drivers', 'https://inshur.com/en-gb/blog/uber-exec-and-uber-lux-which-cars-qualify-and-how-do-you-get-there']],
      uberexec: [['Mercedes E-Class', 'BMW 5 Series', 'Audi A6'], ['Uber\u2019s list for London', 'https://www.uber.com/gb/en/blog/uber-exec-upgrades-london/']],
      boltcomfort: [['\u0160koda Superb', 'Volkswagen Passat', 'Toyota Camry'], BOLT],
      boltpremium: [['Mercedes E-Class', 'BMW 5 Series', 'Tesla Model S'], BOLT],
      boltxl: [['Mercedes Vito', 'Toyota Prius Plus'], ['Bolt\u2019s lists for Spain and Berlin', 'https://bolt.eu/en/support/articles/7864286054162/']],
      cabify: [['\u0160koda Octavia'], CABIFY],
      cabifycomfort: [['\u0160koda Superb', 'Tesla Model 3', 'Mercedes C-Class'], CABIFY],
      cabifygroup: [['Mercedes V-Class'], CABIFY],
      freenowtaxi: EU_TAXI, ubertaxi: EU_TAXI, bolttaxi: EU_TAXI, taxi: EU_TAXI
    }
  };
  const PLAIN = { normal: 'Ordinary car', fast: 'Ordinary car', comfort: 'Newer car with more legroom', van: 'Big car or van', luxury: 'High-end car' };
  /** { kind, models, from: [text, link] } for one ride. `models` is empty when no source names any. */
  window.carsFor = function (p, city) {
    const kind = !p.surge && !p.type ? 'Ordinary taxi' : PLAIN[p.type || 'normal'];
    const taxi = !p.surge, newYork = city === CITIES.newyork && p.id === 'taxi';
    if (newYork) return { kind, models: ['Toyota Sienna', 'Toyota RAV4'], from: ['a count of New York taxis', 'https://tlchelp.io/vehicles'] };
    // Britain's black cabs are not like the taxis in the rest of Europe
    const hit = taxi && city.cc === 'gb' ? null : CARS[city.cc === 'us' || city.cc === 'mx' ? city.cc : 'eu'][p.id];
    return hit ? { kind: hit[2] ? `${hit[2]} ${kind.toLowerCase()}` : kind, models: hit[0], from: hit[1] } : { kind, models: [], from: null };
  };
}
