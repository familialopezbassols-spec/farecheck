/*
 * Demo map source, for previews hosted where the app can't reach outside map services
 * (for example a Claude page). No street map, no live search or routing:
 *  - search looks through a built-in list of well-known places in each city
 *  - tapping the map names the nearest of those places
 *  - route() throws, so the app falls back to its distance-based estimate
 * Used when FARECHECK_CONFIG.demo is true. The real app uses MAPS.osm or MAPS.google.
 */
{
  const P = (main, rest, lat, lng) => ({ main, rest, lat, lng, label: `${main}, ${rest}` });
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
    P('Praça do Comércio', 'Baixa, Lisboa', 38.70760, -9.13650),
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
    P('Aeroporto de Lisboa', 'Olivais, Lisboa', 38.77420, -9.13420)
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
        const dot = L.circleMarker([p.lat, p.lng], { radius: 4, weight: 1, color: '#0b5d63', fillOpacity: .5, interactive: false })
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

    async search(q, { bbox: [w, s, e, n] }) {
      const t = plain(q.trim());
      if (!t) return [];
      return PLACES.filter(p => p.lng >= w && p.lng <= e && p.lat >= s && p.lat <= n && plain(p.label).includes(t)).slice(0, 6);
    },

    async reverse(lat, lng) {
      const pt = { lat, lng };
      const best = PLACES.reduce((b, p) => (!b || kmBetween([p.lat, p.lng], [lat, lng]) < kmBetween([b.lat, b.lng], [lat, lng])) ? p : b, null);
      return best && near(best, pt, 0.6) ? `Near ${best.main}` : `Pin at ${lat.toFixed(4)}, ${lng.toFixed(4)}`;
    },

    async route() { throw new Error('No router in the demo'); }
  };
}
