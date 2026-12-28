# Selling ads and paid links

The model is Kayak's: riders use the app free and companies pay to reach them. Nothing here is switched on until you add an ad or a link.

## What you can sell
1. **An ad under the prices.** Always labelled "Ad". Works on the current site, with no server.
2. **Ads people watch for credits.** 10 seconds each, 2 ads = 1 credit, at most 20 a day. Needs credits switched on (CREDITS-GUIDE.md).
3. **Paid links to ride companies.** If a company agrees to pay per tap or per ride, put its link in `partnerLinks` in `js/config.js`.

## Pricing the watched ads
Each watched ad costs you half a cent in credits, so charge more than 0.5 cents per view, which is €5 per 1,000 views. Everyone who earns credits is also not buying them.

## Rules to keep
- Never let money change the order of the prices without saying so. EU rules require paid ranking to be disclosed.
- Label every ad. Don't run scams, and get an adult to agree the deal and send the invoice.
- Update `store/privacy-policy.html` and `store/LISTING.md` first. Both say the app has no ads.
- Ads from networks such as Google's are not built. They need an approved account and, in Europe, a cookie consent box.

## Adding an ad
Add it to `ADS` in `js/ads.js`, following the example at the top of that file. It appears once the site updates.

## Counting
With the server running, set `clicksApi` in `js/config.js` to its `/api` address. `node server/ad-report.js` then prints views and taps per month to show the business. The counts are simple and could be inflated by someone determined, so look for odd jumps before you send a bill.

## Message to a local business
> Hi! I run Farecheck, a free app that compares taxi and ride prices. People open it when they are about to travel nearby. Would you like to show an ad to them? You choose the text and link, it is clearly marked as an ad, and you can stop at any time. The first month is free so you can see if it works.
