# Support goal progress Worker

Feeds the supporter count on the reader-support card and the inline goal lines.
The site works without it: until this is live, the card shows only the goal and the days left.

## Set up (about 10 minutes)

1. **Restricted key.** Stripe Dashboard > Developers > API keys > Create restricted key.
   Name it `milecheck-support-progress`. Set **Checkout Sessions** to **Read**. Leave everything else at None.
2. **Payment link ids.** Stripe Dashboard > Payment links. Open each of the five support links
   ($1, $3, $5, $10, other amount) and copy its id (starts with `plink_`). Paste them into
   `PAYMENT_LINKS` in `wrangler.toml`.
3. **Secret.** From this folder: `npx wrangler secret put STRIPE_KEY` and paste the restricted key.
   The key never goes in this repo.
4. **Deploy.** `npx wrangler deploy`. It answers at `https://api.milecheckapp.com/support/progress`.
5. **Check.** Open that address. You should see `{"supporters":…,"amount_cents":…,"updated":…}`.

## How it counts

- Completed, paid Checkout Sessions on those five links since `GOAL_START`.
- Someone who chips in twice counts twice.
- Refunded payments still count.
- The result is cached for 10 minutes.
