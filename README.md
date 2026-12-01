# growfuison.github.io

## AK ZUNO storefront

The public storefront is deployed on Netlify at https://akzuno.netlify.app/.
The source stays on GitHub. Netlify currently serves a static catalogue preview;
order intake and tracking are intentionally disabled there. Netlify rewrites
/api/intake to the static intake.json file, but it does not proxy /api/requests
or /api/requests/status to Cloudflare. Do not set intake.json to open: the form
would appear but submissions and tracking would not work.

The Cloudflare Worker + D1 deployment is a separate same-origin storefront and
API path. Use its Worker URL for end-to-end order tests unless a verified
Netlify-to-Worker API proxy is configured. Do not open customer orders until
the D1 database, rate limiter, business contact, privacy notice and end-to-end
checks below are complete. GitHub Pages limits exclude commercial stores, so
keep the legacy Pages workflow out of the release branch's deployment path.

### Deploy on Workers Free

1. Confirm the existing Cloudflare account is on Workers Free. Create the
   `akzuno-orders` D1 database in that account and put its ID in
   `wrangler.toml`. Select a free `workers.dev` subdomain if prompted.
2. Run `npx wrangler@4 d1 migrations apply akzuno-orders --remote` and
   `npx wrangler@4 deploy`. Intake defaults to closed.
3. Verify the public catalogue, mobile layout, security headers and closed
   intake. Configure an owner-approved public `BUSINESS_EMAIL` in the Worker
   variables. Complete the privacy notice in the storefront with the actual
   collection purpose, stored fields, 90-day retention and privacy contact.
   Only then set `PRIVACY_NOTICE_READY` to `true`.
4. Set `ORDER_INTAKE` to `open` only after the store has confirmed the
   business contact, fulfillable product types and privacy notice. Preserve
   dashboard variables during later deployments. Use the Worker URL (not the
   catalogue-only Netlify URL) for the first end-to-end test: submit a marked
   synthetic request, verify the private D1 record and status link, and confirm
   the operator can update the status. Close intake if any production check
   fails. Never change the Netlify `intake.json` to open unless a verified
   Netlify-to-Worker API proxy has also been configured.

### Order operations

Use the Cloudflare dashboard's D1 console with the store owner's account.
The request receipt confirms storage and provides a private customer tracking
link. Email follow-up is manual. Review requests and disclose the verified
plan, region, validity, price and delivery terms before sending an offer.
Update `status` and `updated_at` together after each step.

```sql
SELECT id, category, product, plan, region, email, status, created_at
FROM orders WHERE status IN ('received', 'reviewing')
ORDER BY created_at;

UPDATE orders SET status = 'reviewing', updated_at = CURRENT_TIMESTAMP
WHERE id = 'replace-with-request-id' AND status = 'received';
```

Status sequence: received → reviewing → offer_sent → processing → delivered.
Use closed for cancelled or unfulfillable requests. Tell the customer by email
when the offer is ready or delivery changes. Update processing after payment
verification outside the site. Requests expire from tracking after 90 days
and the scheduled job removes expired records daily. Keep the D1 dashboard and
customer data restricted to authorized operators.
