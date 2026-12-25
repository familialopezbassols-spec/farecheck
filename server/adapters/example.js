/*
 * Demo adapter, so you can see a "Live" price in the app before any partnership exists.
 * Turn it on with:  FARECHECK_DEMO_LIVE=1 node server/server.js
 * It returns a made-up Bolt price. Delete this file (and its line in server.js) for launch.
 */
module.exports = {
  async quote(trip) {
    if (!process.env.FARECHECK_DEMO_LIVE) return {};
    const km = Math.hypot(trip.pickup.lat - trip.dropoff.lat, (trip.pickup.lng - trip.dropoff.lng) * 0.77) * 111;
    const price = Math.round((2 + km * 1.3) * 100) / 100;
    return { bolt: { low: price, high: price, currency: 'EUR' } };
  }
};
