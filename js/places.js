/*
 * Well-known places, stations and airport stops in each city, offered before the rider types and matched as they type.
 * They work even when the address search is slow or down. Every position was looked up in OpenStreetMap
 * (data © OpenStreetMap contributors) in December 2026 and checked by hand; airports use the terminal or its station,
 * never the middle of the runways.
 */
window.FAMOUS = {
  madrid: [["Puerta del Sol", 40.41686, -3.70388], ["Estadio Santiago Bernabéu", 40.45304, -3.6882], ["Museo del Prado", 40.41379, -3.69204], ["Palacio Real de Madrid", 40.41674, -3.71362], ["Estación de Atocha", 40.40746, -3.69028], ["Airport, Terminal 4", 40.49233, -3.59359], ["Airport, Terminal 1", 40.46263, -3.57101]],
  barcelona: [["Sagrada Família", 41.4035, 2.17443], ["Plaça de Catalunya", 41.38685, 2.16889], ["Park Güell", 41.41423, 2.15246], ["Camp Nou", 41.38088, 2.12282], ["Barcelona Sants", 41.37901, 2.13996], ["Airport, Terminal 1", 41.28895, 2.07467]],
  lisbon: [["Praça do Comércio", 38.70772, -9.13652], ["Torre de Belém", 38.69159, -9.21593], ["Castelo de São Jorge", 38.71393, -9.13348], ["Gare do Oriente", 38.76782, -9.09922], ["Airport, Terminal 1", 38.76898, -9.12909]],
  berlin: [["Brandenburger Tor", 52.51627, 13.3777], ["Alexanderplatz", 52.52198, 13.41364], ["Berlin Hauptbahnhof", 52.52502, 13.36945], ["East Side Gallery", 52.50445, 13.44084], ["Airport BER, Terminal 1", 52.3644, 13.51225]],
  munich: [["Marienplatz", 48.13714, 11.5754], ["München Hauptbahnhof", 48.14073, 11.55694], ["Allianz Arena", 48.21879, 11.62363], ["Englischer Garten", 48.15255, 11.5921], ["Airport, Terminal 2", 48.35424, 11.79102]],
  hamburg: [["Elbphilharmonie", 53.54129, 9.98421], ["Hamburg Hauptbahnhof", 53.55298, 10.00676], ["Miniatur Wunderland", 53.54382, 9.98894], ["Reeperbahn", 53.54964, 9.95745], ["Hamburg Airport station", 53.63266, 10.00667]],
  frankfurt: [["Römerberg", 50.11021, 8.68217], ["Frankfurt Hauptbahnhof", 50.10665, 8.66258], ["Messe Frankfurt", 50.11185, 8.65085], ["Palmengarten", 50.12367, 8.65596], ["Airport, Terminal 1", 50.0515, 8.57258]],
  paris: [["Tour Eiffel", 48.85826, 2.2945], ["Arc de Triomphe", 48.87378, 2.29504], ["Musée du Louvre", 48.86115, 2.33803], ["Gare du Nord", 48.87957, 2.35721], ["Sacré-Cœur", 48.88681, 2.34302], ["Airport CDG, Terminal 2 station", 49.00402, 2.57111], ["Airport Orly 4", 48.72856, 2.37107]],
  rome: [["Colosseo", 41.89094, 12.4919], ["Fontana di Trevi", 41.90098, 12.48328], ["Roma Termini", 41.89962, 12.50625], ["Basilica di San Pietro", 41.90216, 12.45371], ["Airport FCO, Terminal 3", 41.79558, 12.25103]],
  milan: [["Duomo di Milano", 45.46417, 9.19161], ["Milano Centrale", 45.48485, 9.2037], ["San Siro", 45.4782, 9.12396], ["Navigli", 45.45204, 9.17565], ["Linate Airport station", 45.46284, 9.27822], ["Malpensa Airport, T1 station", 45.62715, 8.71125]],
  vienna: [["Stephansdom", 48.20849, 16.37313], ["Schloss Schönbrunn", 48.18499, 16.31157], ["Wien Hauptbahnhof", 48.18499, 16.37794], ["Prater", 48.21674, 16.39591], ["Vienna Airport station", 48.12023, 16.56427]],
  brussels: [["Grand-Place", 50.84673, 4.35241], ["Atomium", 50.89492, 4.34138], ["Gare du Midi", 50.83578, 4.33605], ["Parc du Cinquantenaire", 50.84049, 4.39298], ["Brussels Airport", 50.89834, 4.48326]],
  amsterdam: [["Amsterdam Centraal", 52.3789, 4.90058], ["Rijksmuseum", 52.35984, 4.88504], ["Anne Frank Huis", 52.37516, 4.88408], ["Vondelpark", 52.3572, 4.86412], ["Schiphol Airport", 52.30956, 4.76224]],
  dublin: [["Trinity College", 53.34442, -6.25896], ["Temple Bar", 53.3455, -6.26311], ["Guinness Storehouse", 53.34186, -6.28673], ["Heuston Station", 53.3465, -6.29297], ["Airport, Terminal 2", 53.42661, -6.23996]],
  london: [["Big Ben", 51.5007, -0.12457], ["Tower Bridge", 51.50552, -0.07537], ["King's Cross Station", 51.5324, -0.12302], ["Buckingham Palace", 51.50083, -0.143], ["British Museum", 51.51931, -0.12671], ["Heathrow, Terminal 5", 51.47252, -0.48773], ["Gatwick, South Terminal", 51.15779, -0.16255]],
  warsaw: [["Stare Miasto", 52.24977, 21.01252], ["Pałac Kultury i Nauki", 52.23177, 21.0058], ["Warszawa Centralna", 52.22882, 21.00316], ["Łazienki Królewskie", 52.21506, 21.03581], ["Chopin Airport station", 52.16963, 20.97533]],
  prague: [["Karlův most, Old Town side", 50.08611, 14.41403], ["Staroměstské náměstí", 50.08745, 14.42097], ["Pražský hrad", 50.09081, 14.40052], ["Praha hlavní nádraží", 50.08296, 14.43609], ["Airport, Terminal 2", 50.10526, 14.26637]],
  budapest: [["Országház", 47.50705, 19.04592], ["Széchenyi fürdő", 47.51844, 19.08252], ["Halászbástya", 47.50231, 19.0347], ["Keleti pályaudvar", 47.50041, 19.08398], ["Airport, Terminal 2A", 47.43266, 19.26129]],
  athens: [["Acropolis", 37.97169, 23.72632], ["Syntagma Square", 37.97552, 23.73495], ["Monastiraki", 37.97636, 23.72595], ["Piraeus station and port", 37.94811, 23.64231], ["Athens Airport station", 37.93698, 23.94481]],
  geneva: [["Jet d'Eau", 46.20738, 6.15589], ["Gare Cornavin", 46.20996, 6.14163], ["Palais des Nations", 46.22571, 6.14081], ["CERN Globe", 46.23397, 6.05572], ["Geneva Airport", 46.23133, 6.11027]],
  zurich: [["Zürich HB", 47.3781, 8.53936], ["Grossmünster", 47.37012, 8.54391], ["Bahnhofstrasse", 47.36966, 8.53883], ["FIFA Museum", 47.36358, 8.53152], ["Zürich Airport", 47.4501, 8.5619]],
  copenhagen: [["Nyhavn", 55.67974, 12.59089], ["Tivoli", 55.67342, 12.56918], ["Den Lille Havfrue", 55.69287, 12.59929], ["København H", 55.67276, 12.56468]],
  stockholm: [["Gamla Stan", 59.325, 18.07082], ["Vasamuseet", 59.32815, 18.09137], ["Stockholm Central", 59.33015, 18.05821], ["Stadshuset", 59.32749, 18.05421], ["Arlanda, Terminal 5", 59.65142, 17.93109]],
  oslo: [["Operahuset", 59.90752, 10.75268], ["Oslo S", 59.91103, 10.75314], ["Vigelandsparken", 59.92659, 10.70165], ["Holmenkollen", 59.96445, 10.66679], ["Oslo Airport station", 60.19315, 11.09682]],
  helsinki: [["Tuomiokirkko", 60.17042, 24.95218], ["Kauppatori", 60.1672, 24.95326], ["Helsingin päärautatieasema", 60.17155, 24.94059], ["Helsinki Airport station", 60.31575, 24.96856]],
  newyork: [["Times Square", 40.75701, -73.98597], ["Grand Central Terminal", 40.75269, -73.97725], ["Empire State Building", 40.74844, -73.98566], ["Brooklyn Bridge, City Hall side", 40.71286, -74.00424], ["Penn Station", 40.75024, -73.99281], ["JFK, Terminal 4", 40.63981, -73.78149], ["LaGuardia, Terminal B", 40.7729, -73.87208]],
  losangeles: [["Hollywood Walk of Fame", 34.10207, -118.34095], ["Santa Monica Pier", 34.0089, -118.4974], ["Griffith Observatory", 34.11822, -118.30029], ["Union Station", 34.05606, -118.2359], ["LAX, Terminal B", 33.94285, -118.40946]],
  chicago: [["Millennium Park", 41.88268, -87.62334], ["Willis Tower", 41.87874, -87.63596], ["Wrigley Field", 41.94818, -87.65556], ["Union Station", 41.8787, -87.64041], ["O'Hare, Terminal 1", 41.97947, -87.90556], ["Midway Airport station", 41.78672, -87.73801]],
  sanfrancisco: [["Union Square", 37.78794, -122.40752], ["Pier 39", 37.81001, -122.41048], ["Golden Gate Bridge", 37.80732, -122.4751], ["Ferry Building", 37.79555, -122.39347], ["SFO Airport station", 37.61622, -122.39152]],
  boston: [["Fenway Park", 42.34646, -71.0971], ["Faneuil Hall", 42.36003, -71.05623], ["South Station", 42.35077, -71.05546], ["Harvard Square", 42.37347, -71.11894], ["Logan Airport, Terminal B", 42.36273, -71.01837]],
  washington: [["The White House", 38.89764, -77.03655], ["Lincoln Memorial", 38.88926, -77.05021], ["US Capitol", 38.88981, -77.00902], ["Union Station", 38.89777, -77.00741], ["Reagan Airport station", 38.85342, -77.04404]],
  miami: [["South Beach", 25.78061, -80.12989], ["Wynwood Walls", 25.80114, -80.19966], ["Bayside Marketplace", 25.77824, -80.1871], ["Vizcaya", 25.7447, -80.21158], ["Miami Airport, departures", 25.79352, -80.2781]],
  mexicocity: [["Zócalo", 19.43265, -99.1332], ["Ángel de la Independencia", 19.427, -99.16767], ["Palacio de Bellas Artes", 19.4355, -99.14126], ["Castillo de Chapultepec", 19.42046, -99.18209], ["Museo Frida Kahlo", 19.35514, -99.16236], ["Airport T1, Metro Terminal Aérea", 19.43399, -99.08826]],
  guadalajara: [["Catedral de Guadalajara", 20.67713, -103.34697], ["Hospicio Cabañas", 20.67687, -103.33771], ["Estadio Akron", 20.68185, -103.46267], ["Tlaquepaque", 20.63968, -103.31183], ["Airport, Terminal 1", 20.5251, -103.30113]],
  monterrey: [["Macroplaza", 25.67081, -100.30924], ["Parque Fundidora", 25.6771, -100.28219], ["Barrio Antiguo", 25.66553, -100.30679], ["Estadio BBVA", 25.66911, -100.24445], ["Airport, Terminal A", 25.77855, -100.11376]]
};
