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
