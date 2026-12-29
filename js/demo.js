/*
 * Demo map source, for previews hosted where the app can't reach outside map services
 * (for example a Claude page). No street map, no live search or routing:
 *  - search looks through a built-in list of well-known places in each city
 *  - tapping the map names the nearest of those places
 *  - route() throws, so the app falls back to its distance-based estimate
 * Used when FARECHECK_CONFIG.demo is true. The real app uses MAPS.osm or MAPS.google.
 */
{
  let cc = 'es';
  const P = (main, rest, lat, lng, country) => ({ main, rest, lat, lng, cc: cc = country || cc, label: `${main}, ${rest}` }); // country carries on to the next lines
  const PLACES = [
    // Madrid
    P('Puerta del Sol', 'Centro, Madrid', 40.41694, -3.70358),
    P('Plaza Mayor', 'Centro, Madrid', 40.41553, -3.70740),
    P('Palacio Real', 'Centro, Madrid', 40.41796, -3.71428),
    P('Gran Vía (Callao)', 'Centro, Madrid', 40.42010, -3.70590),
    P('Plaza de España', 'Moncloa, Madrid', 40.42350, -3.71220),
    P('Templo de Debod', 'Moncloa, Madrid', 40.42400, -3.71770),
    P('Malasaña (Plaza del Dos de Mayo)', 'Centro, Madrid', 40.42680, -3.70420),
    P('Plaza de Cibeles', 'Retiro, Madrid', 40.41930, -3.69310),
    P('Museo del Prado', 'Retiro, Madrid', 40.41378, -3.69214),
    P('Museo Reina Sofía', 'Arganzuela, Madrid', 40.40800, -3.69460),
    P('Parque del Retiro', 'Retiro, Madrid', 40.41530, -3.68440),
    P('Lavapiés', 'Centro, Madrid', 40.40880, -3.70110),
    P('Estación de Atocha', 'Arganzuela, Madrid', 40.40662, -3.68915),
    P('Nuevos Ministerios', 'Chamartín, Madrid', 40.44610, -3.69220),
    P('Estadio Santiago Bernabéu', 'Chamartín, Madrid', 40.45306, -3.68835),
    P('Plaza de Castilla', 'Chamartín, Madrid', 40.46640, -3.68890),
    P('Estación de Chamartín', 'Chamartín, Madrid', 40.47210, -3.68240),
    P('Estadio Metropolitano', 'San Blas, Madrid', 40.43620, -3.59950),
    P('IFEMA', 'Barajas, Madrid', 40.46370, -3.61620),
    P('Aeropuerto Madrid-Barajas T4', 'Barajas, Madrid', 40.49150, -3.59350),
    P('Aeropuerto Madrid-Barajas T1', 'Barajas, Madrid', 40.46760, -3.57000),
    // Barcelona
    P('Plaça de Catalunya', 'Eixample, Barcelona', 41.38700, 2.17000),
    P('Casa Batlló', 'Eixample, Barcelona', 41.39160, 2.16490),
    P('Sagrada Família', 'Eixample, Barcelona', 41.40360, 2.17440),
    P('Park Güell', 'Gràcia, Barcelona', 41.41450, 2.15270),
    P('Gràcia (Plaça del Sol)', 'Gràcia, Barcelona', 41.40080, 2.15720),
    P('Hospital Clínic', 'Eixample, Barcelona', 41.38990, 2.15260),
    P('Arc de Triomf', 'Ciutat Vella, Barcelona', 41.39100, 2.18060),
    P('Estació de França', 'Ciutat Vella, Barcelona', 41.38390, 2.18520),
    P('Port Vell (Mirador de Colom)', 'Ciutat Vella, Barcelona', 41.37580, 2.17780),
    P('Platja de la Barceloneta', 'Ciutat Vella, Barcelona', 41.37840, 2.19250),
    P('Plaça d\u2019Espanya', 'Sants-Montjuïc, Barcelona', 41.37510, 2.14910),
    P('Montjuïc (MNAC)', 'Sants-Montjuïc, Barcelona', 41.36860, 2.15340),
    P('Estació de Sants', 'Sants-Montjuïc, Barcelona', 41.37920, 2.14000),
    P('Camp Nou', 'Les Corts, Barcelona', 41.38090, 2.12280),
    P('Aeroport del Prat T1', 'El Prat de Llobregat', 41.28920, 2.07320),
    P('Aeroport del Prat T2', 'El Prat de Llobregat', 41.30360, 2.07310),
    // Lisbon
    P('Praça do Comércio', 'Baixa, Lisboa', 38.70760, -9.13650, 'pt'),
    P('Rossio', 'Baixa, Lisboa', 38.71390, -9.13910),
    P('Cais do Sodré', 'Misericórdia, Lisboa', 38.70590, -9.14520),
    P('Bairro Alto (São Pedro de Alcântara)', 'Misericórdia, Lisboa', 38.71540, -9.14440),
    P('Castelo de São Jorge', 'Santa Maria Maior, Lisboa', 38.71390, -9.13340),
    P('Alfama (Miradouro de Santa Luzia)', 'Santa Maria Maior, Lisboa', 38.71180, -9.13020),
    P('Santa Apolónia', 'São Vicente, Lisboa', 38.71370, -9.12270),
    P('Marquês de Pombal', 'Santo António, Lisboa', 38.72530, -9.15000),
    P('LX Factory', 'Alcântara, Lisboa', 38.70350, -9.17880),
    P('Mosteiro dos Jerónimos', 'Belém, Lisboa', 38.69790, -9.20670),
    P('Torre de Belém', 'Belém, Lisboa', 38.69160, -9.21600),
    P('Estádio da Luz', 'São Domingos de Benfica, Lisboa', 38.75270, -9.18470),
    P('Gare do Oriente', 'Parque das Nações, Lisboa', 38.76790, -9.09900),
    P('Aeroporto de Lisboa', 'Olivais, Lisboa', 38.77420, -9.13420),
    // Paris
    P('Tour Eiffel', '7e, Paris', 48.85837, 2.29448, 'fr'),
    P('Musée du Louvre', '1er, Paris', 48.86061, 2.33764),
    P('Gare du Nord', '10e, Paris', 48.88090, 2.35530),
    P('Sacré-Cœur', '18e, Paris', 48.88670, 2.34310),
    P('Aéroport Charles de Gaulle', 'Roissy', 49.00970, 2.54790),
    P('Aéroport d\u2019Orly', 'Orly', 48.72620, 2.36520),
    // London
    P('Big Ben', 'Westminster, London', 51.50070, -0.12460, 'gb'),
    P('King\u2019s Cross Station', 'Camden, London', 51.53080, -0.12380),
    P('Tower Bridge', 'Southwark, London', 51.50550, -0.07540),
    P('Camden Market', 'Camden, London', 51.54150, -0.14650),
    P('Heathrow Airport', 'Hillingdon, London', 51.47000, -0.45430),
    // Berlin
    P('Brandenburger Tor', 'Mitte, Berlin', 52.51630, 13.37770, 'de'),
    P('Alexanderplatz', 'Mitte, Berlin', 52.52190, 13.41320),
    P('East Side Gallery', 'Friedrichshain, Berlin', 52.50500, 13.43970),
    P('Flughafen Berlin Brandenburg', 'Schönefeld', 52.36670, 13.50330),
    // Rome
    P('Colosseo', 'Centro, Roma', 41.89020, 12.49220, 'it'),
    P('Fontana di Trevi', 'Centro, Roma', 41.90090, 12.48330),
    P('Roma Termini', 'Esquilino, Roma', 41.90100, 12.50180),
    P('Aeroporto di Fiumicino', 'Fiumicino', 41.80030, 12.23890),
    // Amsterdam
    P('Amsterdam Centraal', 'Centrum, Amsterdam', 52.37910, 4.90030, 'nl'),
    P('Rijksmuseum', 'Zuid, Amsterdam', 52.36000, 4.88520),
    P('Schiphol Airport', 'Haarlemmermeer', 52.31050, 4.76830),
    // New York
    P('Times Square', 'Manhattan, New York', 40.75800, -73.98550, 'us'),
    P('Central Park', 'Manhattan, New York', 40.78120, -73.96650),
    P('Grand Central Terminal', 'Manhattan, New York', 40.75270, -73.97720),
    P('Brooklyn Bridge', 'Brooklyn, New York', 40.70610, -73.99690),
    P('JFK Airport', 'Queens, New York', 40.64130, -73.77810),
    // Los Angeles, Chicago, San Francisco
    P('Hollywood Walk of Fame', 'Hollywood, Los Angeles', 34.10160, -118.32670),
    P('Santa Monica Pier', 'Santa Monica, Los Angeles', 34.00830, -118.49870),
    P('LAX Airport', 'Los Angeles', 33.94160, -118.40850),
    P('Millennium Park', 'The Loop, Chicago', 41.88260, -87.62260),
    P('Wrigley Field', 'Lake View, Chicago', 41.94840, -87.65530),
    P('Union Square', 'Downtown, San Francisco', 37.78800, -122.40750),
    P('Golden Gate Bridge', 'Presidio, San Francisco', 37.81990, -122.47830)
  ];
  const plain = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const near = (p, c, km) => kmBetween([p.lat, p.lng], [c.lat, c.lng]) <= km;

  MAPS.demo = {
    name: 'Demo places',
    supportsTransit: false,

    async createMap(el, center, zoom) {
      const view = await MAPS.osm.createMap(el, center, zoom, { tiles: false });
      // Small labelled dots for the built-in places, so there's something to aim at.
      const labels = PLACES.map(p => {
        const dot = L.circleMarker([p.lat, p.lng], { radius: 4, weight: 1, color: '#62666c', fillOpacity: .5, interactive: false })
          .bindTooltip(p.main, { permanent: true, direction: 'right', offset: [10, 0], className: 'demo-label' })
          .addTo(view.leaflet);
        return dot.getTooltip();
      });
      // Hide a name when it would sit on top of one already shown; zooming in reveals it.
      const declutter = () => {
        const shown = [];
        for (const t of labels) {
          const el = t.getElement();
          if (!el) continue;
          const r = el.getBoundingClientRect();
          const hit = shown.some(s => r.left < s.right + 4 && r.right + 4 > s.left && r.top < s.bottom && r.bottom > s.top);
          el.style.visibility = hit ? 'hidden' : '';
          if (!hit) shown.push(r);
        }
      };
      view.leaflet.on('moveend zoomend resize', () => requestAnimationFrame(declutter));
      requestAnimationFrame(declutter);
      return view;
    },

    async search(q, { center }) {
      const t = plain(q.trim());
      if (!t) return [];
      const away = p => kmBetween([p.lat, p.lng], [center.lat, center.lng]);
      return PLACES.filter(p => plain(p.label).includes(t)).sort((a, b) => away(a) - away(b)).slice(0, 6);
    },

    async reverse(lat, lng) {
      const pt = { lat, lng };
      const best = PLACES.reduce((b, p) => (!b || kmBetween([p.lat, p.lng], [lat, lng]) < kmBetween([b.lat, b.lng], [lat, lng])) ? p : b, null);
      return { label: best && near(best, pt, 0.6) ? `Near ${best.main}` : `Pin at ${lat.toFixed(4)}, ${lng.toFixed(4)}`, cc: best && near(best, pt, 60) ? best.cc : undefined };
    },

    async route() { throw new Error('No router in the demo'); }
  };
}
