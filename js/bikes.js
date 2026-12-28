/*
 * Rental bikes and scooters, city by city: who is really there, the web page to open, and the price.
 * Checked December 2026. Prices marked est are from guides or news, or are typical, not an official list.
 *
 * Each option: [name, kind, link, price, extra]
 *   price  [base, minutes included, then this much, per this many minutes], null when it isn't published
 *   extra  { note, est, pass (day pass), area (only in part of the city), members (visitors can't use it), season: [first, last month] }
 */
{
  const LIME = 'https://www.li.me/', DOTT = 'https://ridedott.com/', VOI = 'https://www.voi.com/', BOLT = 'https://bolt.eu/', DONKEY = 'https://www.donkey.bike/',
    BIRD = 'https://bird.co/', VEO = 'https://www.veoride.com/', RYDE = 'https://www.ryde-technology.com/', NEXT = 'https://www.nextbike.net/';
  const typical = 'typical'; // worked out from the city's sample rate
  const by = (name, kind, link, price = typical, extra = {}) => [name, kind, link, price, { est: true, ...extra }];

  const BIKES = {
    madrid: { known: 'Madrid is hilly, but every BiciMAD bike is electric, so the climbs are easy.', no: 'Madrid took the licences away from its rental scooter companies in 2024, so there are none to rent in the street.',
      list: [['BiciMAD', 'ebike', 'https://www.bicimad.com/en', [2, 60, 4, 60], { est: true, note: 'City bikes, all electric. Cheaper with an account.' }]] },
    barcelona: { known: 'Flat near the sea, with bike lanes across the centre.', no: 'The street-hire bike apps lose their licences on 1 January 2027, and we found no rental scooter apps for visitors.',
      list: [['Bike rental shops', 'bike', 'https://www.barcelona.cat/mobilitat/en/means-of-transport/bike', null, { note: 'The way to rent if you are visiting. The city\u2019s page about cycling.' }],
        ['Bicing', 'bike', 'https://www.bicing.barcelona/', null, { members: 'Residents only', note: 'City bikes. You need a Spanish address and ID number.' }]] },
    lisbon: { known: 'Lisbon is very steep, so pick an electric GIRA.', no: 'Lisbon voted in October 2026 to remove its rental scooters.',
      list: [['GIRA', 'ebike', 'https://www.gira-bicicletasdelisboa.pt/', [10, 45], { est: true, pass: true, note: 'City bikes, mostly electric. Guides disagree on the day pass: \u20ac2 in older ones, \u20ac10 in newer ones.' }]] },
    berlin: { known: 'Flat, with wide streets and plenty of parks to cut through.',
      list: [['nextbike', 'bike', 'https://www.nextbike.de/berlin/en', [1.5, 15, 1.5, 15], { est: true }], ['nextbike electric', 'ebike', 'https://www.nextbike.de/berlin/en', [1.99, 15, .10, 1], {}],
        by('Lime', 'scooter', LIME), by('Bolt', 'scooter', BOLT), by('Voi', 'scooter', VOI), by('Dott', 'scooter', DOTT)] },
    munich: { known: 'Flat, with lovely paths along the Isar.',
      list: [['MyRadl', 'bike', 'https://www.mvv-muenchen.de/mobilitaetsangebote/bike-sharing/index.html', null, { note: 'The new city bikes, since May 2026. First 30 minutes free with an MVV season ticket.' }],
        by('Lime', 'scooter', LIME), by('Bolt', 'scooter', BOLT), by('Voi', 'scooter', VOI), by('Dott', 'scooter', DOTT)] },
    hamburg: { known: 'Flat, and the ride round the Alster lake is a favourite.',
      list: [['StadtRAD', 'bike', 'https://stadtrad.hamburg.de/en/pricelist', null, { note: 'City bikes. 30 minutes free per ride on almost every plan; plans start at \u20ac8.90 a year.' }],
        by('Lime', 'scooter', LIME), by('Bolt', 'scooter', BOLT), by('Voi', 'scooter', VOI)] },
    frankfurt: { known: 'Flat, with easy paths along the river Main.',
      list: [['nextbike', 'bike', 'https://www.nextbike.de/frankfurt/en', [1, 15, 1, 15], { est: true }], ['Call a Bike', 'bike', 'https://www.callabike.de/en/pricelist', null, {}],
        by('Lime', 'scooter', LIME), by('Bolt', 'scooter', BOLT), by('Voi', 'scooter', VOI)] },
    paris: { known: 'Paris is ranked 5th in the world for cycling.', no: 'Paris banned rental scooters in 2023, so it\u2019s bikes here.',
      list: [['V\u00e9lib\u2019', 'ebike', 'https://www.velib-metropole.fr/', [3, 45, 2, 30], { note: 'City bikes. One-ride ticket, normal or electric.' }],
        ['Lime', 'ebike', LIME, [1, 0, .28, 1], { est: true }], by('Dott', 'ebike', DOTT), by('Voi', 'ebike', VOI)] },
    rome: { known: 'Busy roads and cobbles, so take it slowly. The path by the Tiber is the calmest.', scooters: 'You must wear a helmet on a scooter in Italy, rental ones too. Rome is choosing new rental companies, so check the app first.',
      list: [by('Dott', 'ebike', DOTT), by('Lime', 'ebike', LIME), by('Dott', 'scooter', DOTT), by('Lime', 'scooter', LIME)] },
    milan: { known: 'Flat and compact, so a bike is often quicker than a car.', no: 'Most rental scooter companies have left Milan, so don\u2019t count on finding one.',
      list: [['BikeMi', 'bike', 'https://bikemi.com/en', [5, 30], { est: true, pass: true, note: 'City bikes. Electric ones cost extra.' }]] },
    vienna: { known: 'A cycle path runs all the way round the old town on the Ring.', scooters: 'Only two scooter companies are allowed here.',
      list: [['WienMobil Rad', 'bike', 'https://www.wienerlinien.at/wienmobil/rad', [.75, 30, .75, 30], { est: true, note: 'City bikes. About half price with a yearly transport pass.' }],
        ['WienMobil Rad electric', 'ebike', 'https://www.wienerlinien.at/wienmobil/rad', [3.3, 30, 3.3, 30], {}], by('Lime', 'scooter', LIME), by('Voi', 'scooter', VOI)] },
    brussels: { known: 'Hilly in places, so an electric bike helps.', no: 'Brussels bans rental scooters from 1 January 2027.',
      list: [['Villo!', 'bike', 'https://www.villo.be/', null, { note: 'City bikes with 360 stations. 1-day and 7-day tickets.' }],
        by('Dott', 'ebike', DOTT, typical, { note: 'Bike licences are being renewed, so check the app first.' }), by('Voi', 'ebike', VOI, typical, { note: 'Bike licences are being renewed, so check the app first.' })] },
    amsterdam: { known: 'Cycling is the way to get around here: Amsterdam is ranked 4th in the world for it.', no: 'We found no rental scooter apps allowed in Amsterdam. Everyone rides bikes.',
      list: [['OV-fiets', 'bike', 'https://www.ns.nl/en/door-to-door/ov-fiets', [4.95, 1440, 4.95, 1440], { pass: true, note: '24 hours, from train stations. You need a personal Dutch transport card. \u20ac4.80 until the end of 2026.' }],
        ['Donkey Republic', 'bike', DONKEY, null, { note: 'Good for visitors. You unlock it with the app.' }]] },
    dublin: { known: 'The centre is flat and small.', no: 'Dublin has no rental scooter scheme.',
      list: [['Moby', 'ebike', 'https://mobybikes.com/', [1.99, 20, 1.99, 20], {}], ['dublinbikes', 'bike', 'https://www.dublinbikes.ie/en/home', [3.5, 30], { pass: true, note: 'City bikes. Every ride under 30 minutes is included.' }],
        ['Bleeper', 'bike', 'https://bleeperactive.com/', null, {}]] },
    london: { known: 'Follow the Cycleways: marked routes that keep you off the busiest roads.', scooters: 'Rental scooters are a trial in some boroughs only, and you need a driving licence.',
      list: [['Santander Cycles', 'bike', 'https://tfl.gov.uk/modes/cycling/santander-cycles', [1.65, 30, 1.65, 30], {}], ['Santander electric', 'ebike', 'https://tfl.gov.uk/modes/cycling/santander-cycles', [3.3, 30, 3.3, 30], {}],
        ['Lime', 'ebike', LIME, null, {}], by('Voi', 'scooter', VOI, typical, { area: 'Some boroughs' }), by('Lime', 'scooter', LIME, typical, { area: 'Some boroughs' })] },
    warsaw: { known: 'Flat, with long paths by the Vistula.',
      list: [['Veturilo', 'bike', 'https://veturilo.waw.pl/en/cennik/', [0, 20, 1, 40], { est: true, note: 'City bikes. The first 20 minutes are free. Check they are out in winter.' }],
        ['Bolt', 'scooter', BOLT, [0, 0, .89, 1], { est: true }], ['Dott', 'scooter', DOTT, [2, 0, .85, 1], { est: true }], ['Lime', 'scooter', LIME, [3, 0, .85, 1], { est: true }]] },
    prague: { known: 'Hills and cobbles, so the paths by the river are the easiest.', no: 'Prague banned rental scooters from January 2026.',
      list: [['nextbike', 'bike', 'https://www.nextbikeczech.com/', [32, 30, 32, 30], { est: true }], ['Rekola', 'bike', 'https://www.rekola.cz/en/pricing', null, { note: 'The pink bikes. About 59 CZK a month for 4 rides.' }], ['Lime', 'ebike', LIME, null, {}]] },
    budapest: { known: 'Pest is flat and Buda is steep. Margaret Island is a great ride with almost no cars.', scooters: 'Scooters must be left in marked Mobi-points in the centre.',
      list: [['MOL Bubi electric', 'ebike', 'https://bkk.hu/en/travel-information/bubi/', [0, 0, 60, 1], { note: 'New city bikes since August 2026. Nothing to unlock.' }],
        ['MOL Bubi', 'bike', 'https://bkk.hu/en/travel-information/bubi/', null, { note: 'Normal bike: 2,500 Ft for a month.' }], by('Lime', 'scooter', LIME, [250, 0, 50, 1], { note: 'Older price, so check the app.' })] },
    athens: { known: 'Hot and hilly, so many people take the metro or walk in the centre.', scooters: 'Wear a helmet, and stay off pavements and pedestrian streets.',
      list: [by('Lime', 'scooter', LIME), by('Dott', 'scooter', DOTT)] },
    geneva: { known: 'The ride along the lake is the one to do.', no: 'Geneva chose bikes and gave no permits for rental scooters.',
      list: [['V\u00e9loPartage', 'bike', 'https://www.geneve.com/fr/attractions/detail/velopartage-les-velos-en-libre-service-officiels-du-canton-de-geneve', [2, 15, 1.5, 45], { est: true, note: 'City bikes, unlocked with the Donkey Republic app.' }],
        ['V\u00e9loPartage electric', 'ebike', 'https://www.geneve.com/fr/attractions/detail/velopartage-les-velos-en-libre-service-officiels-du-canton-de-geneve', [3.1, 15, 4.4, 45], { est: true }]] },
    zurich: { known: 'Hills on both sides of the lake, so an electric bike helps.', scooters: 'Zurich is cutting its rental companies from eight to three, so check the app first.',
      list: [['PubliBike', 'bike', 'https://publibike.ch/en/zurich', [3, 30, .10, 1], { est: true, note: 'City bikes.' }], ['PubliBike electric', 'ebike', 'https://publibike.ch/en/zurich', [5, 30, .10, 1], { est: true }], by('Lime', 'scooter', LIME), by('Voi', 'scooter', VOI)] },
    copenhagen: { known: 'One of the best cities in the world to cycle: ranked 2nd, with bike lanes nearly everywhere.', scooters: 'Only Lime has scooters, and none can be parked in the old town.',
      list: [['Donkey Republic', 'bike', DONKEY, null, { note: 'Rent by the ride or by the day.' }], ['Baisikeli', 'bike', 'https://baisikeli.dk/bike-rental/', [180, 1440, 180, 1440], { est: true, pass: true, note: 'Bike shop. A whole day.' }], by('Lime', 'scooter', LIME, typical, { area: 'Outside the old town' })] },
    stockholm: { known: 'Islands, bridges and good bike lanes.', scooters: 'Only Voi and Bolt are allowed since July 2026.',
      list: [by('Voi', 'ebike', VOI), by('Voi', 'scooter', VOI), by('Bolt', 'scooter', BOLT)] },
    oslo: { known: 'Easy going down to the fjord, steep coming back, so electric is worth it.',
      list: [['Oslo Bysykkel', 'bike', 'https://oslobysykkel.no/en', [8, 0, 1, 1], { note: 'City bikes.' }], ['Oslo Bysykkel electric', 'ebike', 'https://oslobysykkel.no/en', [8, 0, 2, 1], {}],
        ['Bolt', 'scooter', BOLT, [5, 0, 2.5, 1], { est: true }], ['Voi', 'scooter', VOI, [10, 0, 2.5, 1], { est: true }], by('Ryde', 'scooter', RYDE)] },
    helsinki: { known: 'Ranked 6th in the world for cycling. Flat, with paths by the sea.',
      list: [['City Bikes', 'bike', 'https://www.hsl.fi/en/citybikes', null, { season: [4, 10], note: 'You buy a pass for the season.' }], by('Voi', 'scooter', VOI), by('Dott', 'scooter', DOTT), by('Ryde', 'scooter', RYDE)] },
    newyork: { known: 'The Hudson River Greenway runs down the west side of Manhattan with no cars.', scooters: 'No rental scooters in Manhattan or Brooklyn: only in the East Bronx and eastern Queens.',
      list: [['Citi Bike', 'bike', 'https://citibikenyc.com/', [4.99, 30, .41, 1], {}], ['Citi Bike electric', 'ebike', 'https://citibikenyc.com/', [4.99, 0, .41, 1], { est: true }],
        ['Veo', 'scooter', VEO, [1, 0, .39, 1], { est: true, area: 'East Bronx, eastern Queens' }], ['Lime', 'scooter', LIME, [1, 0, .47, 1], { est: true, area: 'East Bronx, eastern Queens' }]] },
    losangeles: { known: 'The beach path through Santa Monica and Venice is the famous ride.',
      list: [['Metro Bike', 'bike', 'https://bikeshare.metro.net/', [1.75, 30, 1.75, 30], {}], ['Metro Bike electric', 'ebike', 'https://bikeshare.metro.net/', [2.75, 30, 1.75, 30], {}],
        ['Lime', 'scooter', LIME, [1, 0, .44, 1], { est: true }], ['Bird', 'scooter', BIRD, [1, 0, .44, 1], { est: true }]] },
    chicago: { known: 'The Lakefront Trail is the famous ride: 18 miles beside the lake.',
      list: [['Divvy', 'bike', 'https://divvybikes.com/pricing', [1, 0, .20, 1], { est: true }], ['Divvy electric', 'ebike', 'https://divvybikes.com/pricing', [1, 0, .44, 1], {}], ['Divvy', 'scooter', 'https://divvybikes.com/pricing', [1, 0, .44, 1], {}]] },
    sanfrancisco: { known: 'Go electric for the hills. Riding over the Golden Gate Bridge is the classic.', scooters: 'Only Lime is left: Spin stopped in late 2026.',
      list: [['Bay Wheels', 'bike', 'https://www.lyft.com/bikes/bay-wheels/pricing', [1, 0, .19, 1], { est: true }], ['Bay Wheels electric', 'ebike', 'https://www.lyft.com/bikes/bay-wheels/pricing', [1, 0, .49, 1], { est: true }],
        ['Lime', 'scooter', LIME, [1.48, 0, .55, 1], { est: true, note: 'Includes the city fees.' }]] },
    boston: { known: 'The paths on both sides of the Charles River are the best ride.', no: 'Rental scooter companies are not allowed in Boston.',
      list: [['Bluebikes', 'bike', 'https://bluebikes.com/pricing/single-trip', [3, 30, .33, 1], {}], ['Bluebikes electric', 'ebike', 'https://bluebikes.com/pricing/single-trip', [3, 0, .33, 1], {}]] },
    washington: { known: 'Flat, with wide paths along the National Mall.',
      list: [['Capital Bikeshare electric', 'ebike', 'https://capitalbikeshare.com/pricing', [1, 0, .35, 1], {}], ['Capital Bikeshare', 'bike', 'https://capitalbikeshare.com/pricing', [10, 45], { pass: true, note: 'Normal bikes. Every ride under 45 minutes is included.' }],
        by('Lime', 'scooter', LIME), by('Hopp', 'scooter', 'https://gethopp.com/scooters/'), by('Veo', 'ebike', VEO)] },
    miami: { known: 'Flat and sunny. The ride along Miami Beach is the famous one.', scooters: 'App scooters stop from 9 pm to 6 am in Miami Beach.',
      list: [['Citi Bike Miami', 'bike', 'https://citibikemiami.com/', [6.5, 30, 4.95, 30], { est: true }], ['Lime', 'scooter', LIME, [1, 0, .38, 1], { est: true }]] },
    mexicocity: { known: 'Famous for its Sunday rides: on most Sundays about 60 km of streets, including Reforma, go car-free from 8:00 to 14:00. It\u2019s free for everyone.', no: 'The rental scooter trial ended on 31 August 2026, and the city is deciding if they come back.',
      list: [['ECOBICI', 'bike', 'https://ecobici.cdmx.gob.mx/en/plans-and-rates', [134, 45], { pass: true, note: 'City bikes. Every ride under 45 minutes is included.' }]] },
    guadalajara: { known: 'On Sundays the V\u00eda RecreActiva closes main streets to cars so people can ride.',
      list: [['MiBici', 'bike', 'https://www.mibici.net/es/tarifas/', [120, 30], { est: true, pass: true, note: 'City bikes. Every ride under 30 minutes is included.' }]] },
    monterrey: { known: 'Parque Fundidora and the Santa Luc\u00eda riverwalk are the easy places to ride.',
      list: [['Lime', 'ebike', LIME, [10, 0, 2.5, 1], { est: true }], ['Lime', 'scooter', LIME, [10, 0, 2.5, 1], { est: true }], ['Whoosh', 'scooter', 'https://whoosh.bike/', null, { area: 'San Pedro' }]] },
    // Whole countries, where the town isn't one of the cities above
    nl: { known: 'The best country in the world to cycle: Utrecht is ranked 1st.' },
    dk: { known: 'Bike lanes nearly everywhere: Copenhagen is ranked 2nd in the world for cycling.' },
    be: { known: 'Ghent is ranked 3rd in the world for cycling, and Flanders is flat.' },
    mt: { no: 'Malta banned rental scooters in 2024.' }
  };

  const ANYWHERE = [['Typical shared bike', 'ebike', '', typical, { est: true, note: 'What they usually cost. See which app works in your town:' }],
    ['Lime', 'ebike', LIME, null, {}], ['Bolt', 'ebike', BOLT, null, {}], ['nextbike', 'bike', NEXT, null, {}], ['Donkey Republic', 'bike', DONKEY, null, {}]];

  /** What `price` costs for a ride of `min` minutes. null when we don't know. */
  function cost([base, incl = 0, step = null, per = 1], min) {
    const over = Math.ceil(Math.round(min) - incl);
    return over <= 0 ? base : step === null ? null : base + Math.ceil(over / per) * step;
  }

  /**
   * Rental bikes and scooters for a ride of `min` minutes, cheapest first.
   * `best` is the cheapest one anybody can use today, or null. `month` is 1 to 12.
   */
  window.rentalsFor = function (key, min, month = new Date().getMonth() + 1) {
    const city = CITIES[key], b = BIKES[key] || {}, mm = city.micromobility;
    const rows = (b.list || (city.cc === 'us' || city.cc === 'mx' ? ANYWHERE.filter(o => !/Bolt|nextbike|Donkey/.test(o[0])) : ANYWHERE)).map(([name, kind, link, price, x]) => {
      const closed = !!x.season && (month < x.season[0] || month > x.season[1]);
      const value = price === null ? null : cost(price === typical ? [mm.unlock, 0, mm.perMin, 1] : price, min);
      return { name, kind, link, ...x, closed, price: value, tooLong: price !== null && value === null, open: !closed && !x.area && !x.members };
    });
    const rank = r => (r.price === null ? 2 : 0) + (r.open ? 0 : 1);
    rows.sort((a, c) => rank(a) - rank(c) || (a.price ?? 0) - (c.price ?? 0));
    const best = rows.find(r => r.open && r.price !== null) || null, open = rows.filter(r => r.open);
    const tie = !!best && open.filter(r => r.price === best.price).length > 1;
    // Only call it the cheapest when it is alone at the top and nobody else keeps their price to themselves
    const verdict = !best || tie || !best.link ? '' : open.some(r => r.price === null) ? 'Lowest price we know' : 'Cheapest';
    return { rows, best, tie, verdict, known: b.known || '', listed: !!b.list,
      scooters: rows.some(r => r.kind === 'scooter' && r.open), scooterNote: b.no || b.scooters || (b.list ? '' : 'Rental scooters are only in some towns, and some have banned them.'), noScooters: !!b.no };
  };
}
