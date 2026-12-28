# Switching credits on

Credits are built but switched off, so the app is free. Try them with pretend money by adding `?credits=test` to the app's address.

## How it works
- 1 credit = 1 cent = the ride prices for one trip. The same trip is free to look at again for 30 minutes.
- New visitors get 10 free credits (`FREE_CREDITS`).
- Every day from 10:00 to 13:00, each person can start 30 free minutes. To change the hours, edit `QUIET` in **both** `js/credits.js` and `server/credits.js`.
- Packs: €1 = 100, €5 = 500, €10 = 1000 (`PACKS` in `server/credits.js`).
- Public transport, scooter, bike and walking are always free.
- There are no accounts. Credits belong to a code shown under "Top up".

Why 10:00 to 13:00: in 3.3 million New York Uber pickups (June to September 2014, [FiveThirtyEight data](https://github.com/fivethirtyeight/uber-tlc-foil-response)), weekdays at 10:00 to 13:00 ran at about half of the 17:00 peak, the quietest part of the day outside the night. 22:00 was at 68% on weekdays and 89% at weekends. Check this against your own users later.

## Before you take money
1. **An adult has to own the business side.** Stripe needs a verified account holder and a bank account.
2. **Ask an accountant** about registering the business and VAT on digital sales.
3. **Ask a lawyer** for terms of sale and a refund policy. EU buyers normally have 14 days to cancel an online purchase.
4. **Update `store/privacy-policy.html`.** It says the app has no payments. Fill in your name and contact address too.
5. The App Store and Google Play versions stay free. Selling credits there needs Apple's and Google's own payment systems, which take a share and are not built yet.

## Setup
1. Put this project on a host that runs Node.js 18 or newer as **one** always-on process with a **permanent disk**. GitHub Pages can't do it. If the disk is wiped, everyone's credits are lost, so back up `credits.jsonl`.
2. In Stripe, start in **test mode** and add a webhook to `https://YOUR-SERVER/api/stripe/webhook` with the events `checkout.session.completed`, `checkout.session.async_payment_succeeded` and `charge.refunded`.
3. Set these on the host. Never put them in the code, because this repository is public.

| Name | Value |
|---|---|
| `STRIPE_SECRET_KEY` | Stripe's secret key |
| `STRIPE_WEBHOOK_SECRET` | The webhook's signing secret |
| `APP_URL` | The app's full address |
| `FARECHECK_DATA_DIR` | A folder on the permanent disk |
| `TRUST_PROXY` | `1` if the host puts a proxy in front (most do) |

4. Start it with `node server/server.js`.
5. Set `creditsApi: 'https://YOUR-SERVER/api'` in `js/config.js`.
6. Pay with a Stripe test card and check the credits arrive. Then swap in the live keys.

## Known limits
- Prices are worked out on the phone, so someone technical could see them without paying. At 1 cent this shouldn't matter much.
- Clearing the browser gives new free credits. One internet address gets them at most 3 times a day.
- Stripe's fee takes a large part of a €1 top-up. Bigger packs keep more. Check Stripe's current prices.
