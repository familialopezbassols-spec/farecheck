/*
 * Uber live quotes: placeholder until you have API access.
 *
 * Uber only gives price-estimate access to approved partners. Once approved, Uber
 * gives you the endpoint and credentials. Put the credentials in environment variables
 * (UBER_CLIENT_ID, UBER_CLIENT_SECRET, ...), call Uber's estimate endpoint here, and map
 * each Uber product it returns to this app's product ids ('uberx', 'ubercomfort', 'ubertaxi').
 *
 * Until then this returns nothing, and the app keeps showing its own estimate for Uber.
 */
module.exports = {
  async quote(trip) {
    if (!process.env.UBER_CLIENT_ID) return {};

    // Example shape once you have access (endpoint and fields come from Uber's partner docs):
    //
    // const res = await fetch(UBER_ESTIMATE_URL, {
    //   method: 'POST',
    //   headers: { Authorization: `Bearer ${await getUberToken()}`, 'Content-Type': 'application/json' },
    //   body: JSON.stringify({ pickup: trip.pickup, dropoff: trip.dropoff })
    // });
    // const data = await res.json();
    // return { uberx: { low: data.uberx.low, high: data.uberx.high, currency: 'EUR' } };

    return {};
  }
};
