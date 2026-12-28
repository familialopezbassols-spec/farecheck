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
  fast:    { name: 'Fast', note: 'Every car uses the same roads, so what changes is how long you wait. Farecheck can\u2019t see waiting times yet: compare the minutes in two apps before you book.' },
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
