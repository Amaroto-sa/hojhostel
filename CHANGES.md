# HOJ Hostel – Dec 2026 fix round

## Her Dec 4 list
| # | Request | What was done |
|---|---|---|
| 1 | Guest registration (name + host) | NEW: public page `/guest`, API `/api/guests`, admin list `/admin/guests` (sidebar: "Guest Register"). New table `GuestVisit` (additive). Link also shown under the QR card on `/book`. |
| 2 | QR on the main booking page | NEW `components/BookingQr.tsx` shown on `/book` (scan = express New/Extend flow). Admin QR page still gives the printable/downloadable PNG. |
| 3 | Remove "What Happens Next" | Removed from `/book` (QR card sits in that spot). |
| 4 | Logo + orange/black | Whole palette switched green/gold -> black/orange (44 files). **Upload the logo in Admin > Settings (logo_url).** |
| 5 | Broadcast number | No migration. Sender untouched. Every broadcast now ends with "Questions? Call/WhatsApp <whatsapp_number setting>" (set it to 08145416775 in Admin > Settings). |
| 6 | Support messages / ack with number | Inquiry acknowledgement email now shows the number from Settings. NOTE: the chat popup is Tawk.to, NOT this system. Set the auto-reply + number inside the Tawk dashboard; chats are read in the Tawk app. |
| 7 | No booking notification | Admin alert now sent FIRST (independent of customer email), failure is logged, fallback recipient = ADMIN_EMAIL or info@hojhostel.com (old Gmail fallback removed). Also check Admin > Mailing > "Admin Notification Target Email". |
| 8 | Vacant shows 0 / 15 listing | Vacant/occupied now derived live from active residents vs capacity (dashboard + public availability + booking capacity check). Deleting a listing with history now hides it instead of failing. |

## Safety fixes
- `npm run build` no longer uses `--accept-data-loss`.
- Approve is idempotent (double tap can't create duplicate resident/receipt).
- Cancel/approve recompute occupancy from live residents.
- `/api/cron/reminders` now REQUIRES `CRON_SECRET` (add it in Vercel or reminders stop).
- Upload endpoint: images only, max 8MB.
- WhatsApp auto-reply reads rates from the database instead of hardcoded prices.

## Deploy checklist
1. Vercel env: add `CRON_SECRET` (any long random string).
2. Deploy to a Preview first; confirm the build passes (schema push adds `GuestVisit`).
3. Admin > Settings: upload logo, set `whatsapp_number` = 08145416775.
4. Admin > Listings: fix the 14/15 bed listing (edit capacity or Delete -> hides it if it has history).
5. Tawk.to dashboard: auto-reply text with 08145416775.
6. Test: booking -> admin email arrives; approve twice -> only one resident; availability matches dashboard.

## Not fixed (needs decisions)
- ID documents are stored on public Cloudinary URLs (move to authenticated delivery).
- WhatsApp webhook has no signature verification.
- Rotate every credential that was shared in chat or inside the zip.
- Confirm Vercel plan (Hobby is non-commercial).

---

# Round 3: brand colours, hero, page transition

- **Palette:** electric orange `#FF5A00` + gold `#FFB400` (deep orange `#E04600` for hovers). Applied across 47 files; green-tinted greys/shadows removed. Tokens live in `app/globals.css` and `tailwind.config.ts` (`hoj-orange`, `hoj-gold`).
- **Display font:** Fraunces -> Bricolage Grotesque (one change to `--serif`, so every `font-display` heading updates).
- **Hero rewritten (`app/page.tsx`):** one solid black layer instead of photo + 2 gradients + translucent cards; Christmas badge, emoji pills and 4 buttons removed. Headline now uses the real lowest weekly price; the right side is the photo plus a LIVE "Open beds right now" panel (same source as /availability). No stock-photo fallback: if no hero image or gallery photo exists, only the availability panel shows. Set `hero_image_url` in Settings or upload gallery photos.
- **Page transition (`app/template.tsx`):** orange-to-gold wipe + content ease-in on in-site navigation only. Skipped on first load, in /admin, and with reduced-motion.
- Hero load animation is CSS-only and respects reduced-motion.
- Not run through `next build` here (no network). Run a Preview deploy and check /, /book, /availability on a phone.

## Fix: MAINTENANCE no longer overwritten
A listing marked MAINTENANCE by admin was silently reset to AVAILABLE/LIMITED/OCCUPIED by
`GET /api/listings`, resident check-out/renew (`api/residents/[id]`, 2 places) and booking
approve/cancel (`api/bookings/[id]`, 2 places). All five now keep MAINTENANCE and only update the `occupied` count.

## Green removed
All Tailwind `green-*` / `emerald-*` classes (65 lines, incl. /book, success boxes, status badges, login/verify pages),
the green WhatsApp float button, and green headings in client emails are now brand orange/gold.
Kept green ONLY for the Occupied legend (availability page, admin dashboard pill, admin room map) because the client asked
"Occupied = green, Vacant = red". The admin security-login email (lib/auth.ts) is unchanged.
