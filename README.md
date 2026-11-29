# The Glunz Tavern website concept

A concept redesign for The Glunz Tavern, 1202 N Wells St, Chicago. Built by Jason Kemp to show what a new site could do. It is not the tavern's live site, and nothing in it books a table, takes an order or charges a card.

Every page says so at the top and in the footer, and the pages carry `noindex` so search engines skip them.

## What the concept shows

- **Request a table on the site.** Today a table means a phone call. The form takes the date, time, party size and a phone number, and the request lands in a staff inbox. The tavern still confirms by phone.
- **One Order button.** It opens the tavern's own Toast page for pickup, delivery and gift cards. Ordering and payment stay on Toast.
- **Food and drinks on their own pages.** Jump links on the food menu, tabs on the drinks list, and a search box over the whiskey list.
- **A private events form** that asks for the date, the head count and the room.
- **Events with dates.** An event moves to "past nights" the day after it happens.
- **Hours in one place.** The open-now line and the reservation form both read the hours table on the Visit page.

What is not wired: the two forms save to the visitor's own browser (localStorage) and nowhere else. No availability is shown, because the tavern has no booking system to read from. The Toast, Google Maps and Instagram links are real.

## Folder map

```
index.html       All pages. Each page is a <section class="view"> shown by hash routing.
css/site.css     All styles. Colors and fonts are set once at the top under :root.
js/site.js       Routing, open-now line, tabs, whiskey filter, demo forms, demo staff inbox.
img/             Photos (webp) and two screenshots of the current site.
README.md        This file.
```

There is no build step and no framework. Open `index.html` in a browser, or serve the folder with any static server.

Pages are hash routes, so no server rewrites are needed: `#/`, `#/menu`, `#/drinks`, `#/reserve`, `#/private-events`, `#/story`, `#/visit`. The demo staff inbox is at `#/admin` and is not linked from the navigation.

## How to edit

**Hours.** Open `index.html` and find `id="hours-table"`. Each row has `data-open` in 24 hour time (for example `data-open="16:00"`), or `data-closed` for a closed day. Change the attribute and the visible text in the same row. `data-kitchen-close` and `data-last-seating` on the table set the kitchen closing time and the last time the reservation form offers. Also update the short hours list in the footer.

**Links.** Search `index.html` for these and replace all matches:

| Link | Current value |
| --- | --- |
| Online ordering | `https://www.toasttab.com/local/order/the-glunz-tavern-1202-n-wells-street/r-91bf5be1-d333-4058-a70a-39d0a30a45e2` |
| Gift cards | `https://www.toasttab.com/the-glunz-tavern-1202-n-wells-street/giftcards` |
| Directions | `https://www.google.com/maps/dir/?api=1&destination=The+Glunz+Tavern%2C+1202+N+Wells+St%2C+Chicago%2C+IL+60610` |
| Instagram | `https://www.instagram.com/glunztavern` (also set in `SITE.instagram` in `js/site.js`) |
| Phone | `tel:+13126423001` and the text `(312) 642-3001` |

**Menu and drinks.** Each item is one `<li>` inside a `<ul class="fare-list">` in `index.html`. Copy a line, change the name, price and description.

**Events.** In `js/site.js`, add an entry to `SITE.events` with a title, a date (`YYYY-MM-DD`) and a sentence. It shows as upcoming through that date and then moves to past nights.

**Colors and fonts.** All set at the top of `css/site.css`. The two typefaces are Abril Fatface and Old Standard TT, loaded from Google Fonts in the `<head>` of `index.html`.

## Where the facts came from

Checked on November 20, 2026.

- Address, phone, hours, menu, drinks, private event details and history: glunztavern.com.
- Address, phone, open days and operating status: the tavern's Google Maps listing.
- Online ordering hours and the gift card link: the tavern's Toast pages.
- Closing time is shown as "late" because the tavern's site says "late night". Google lists 2am. Confirm before launch.
- A few spellings in the menu and whiskey list were tidied. Please proof them against the printed menu.
- Left off because it could not be confirmed: happy hour or other standing specials, wine and whiskey prices, staff names, reviews.

## Photos to replace before launch

Every photo here was taken from the tavern's own public site for this preview only. Replace each with an owner-supplied photo before launch.

| File | Used on | Note |
| --- | --- | --- |
| `img/storefront-louis-glunz.webp` | Home | Replace with owner-supplied photo before launch. Archive storefront; needs the family's caption and date. |
| `img/pretzel-and-stein.webp` | Home | Replace with owner-supplied photo before launch. Carries a Nancy Veloo watermark; needs the original file and the photographer's permission. |
| `img/old-fashioned-bar.webp` | Home | Replace with owner-supplied photo before launch. Carries a Nancy Veloo watermark. |
| `img/tasting-room.webp` | Home, Private events | Replace with owner-supplied photo before launch. |
| `img/etched-glassware.webp` | Home | Replace with owner-supplied photo before launch. |
| `img/delivery-wagon.webp` | Home, Story | Replace with owner-supplied photo before launch. Archive photo; needs caption and date. |
| `img/store-interior-1900.webp` | Story | Replace with owner-supplied photo before launch. Dated 1900 by its file name on the current site; confirm. |
| `img/storefront-holiday.webp` | Story | Replace with owner-supplied photo before launch. Archive photo; needs caption and date. |
| `img/stained-glass.webp` | Story | Replace with owner-supplied photo before launch. |
| `img/tavern-sign.webp` | Story | Replace with owner-supplied photo before launch. Carries a Nancy Veloo watermark. |
| `img/before-desktop.webp`, `img/before-mobile-menu.webp` | About this concept panel | Screenshots of the current site. Delete at launch along with the panel. |

The tavern's logo file is not used anywhere. The name is set in type.

## Put it on GitHub Pages

1. Create a public repository, for example `glunz-tavern-concept`.
2. Copy `index.html`, `README.md` and the `css`, `js` and `img` folders into it.
3. Add an empty file named `.nojekyll` at the top level.
4. Commit and push to the `main` branch.
5. On GitHub, open the repository, then Settings, then Pages. Under "Build and deployment" choose "Deploy from a branch", pick `main` and `/ (root)`, and save.
6. After a minute the site is live at `https://<account>.github.io/glunz-tavern-concept/`.

All paths are relative, so the site works from a project URL like the one above.

If you are copying these files out of the Claude artifact: the full page is published there as `index.repo.html`. Save it as `index.html` in the repository.

## Launch checklist

- [ ] Owner has checked every fact, price and spelling.
- [ ] Every photo in the table above is replaced with a photo the tavern owns or has permission to use.
- [ ] The concept note, the About this concept panel and the two "before" screenshots are removed.
- [ ] `noindex` is removed: delete `<meta name="robots" content="noindex, nofollow">` from `index.html`.
- [ ] The page title and description are rewritten for the real site.
- [ ] `LocalBusiness` (Restaurant) schema is added with name, address, phone, hours and menu link.
- [ ] The demo forms are swapped for a real backend. The requests should go to a private staff inbox behind a real login (Jason has used Supabase auth for this), with a text or email alert to the host stand.
- [ ] `#/admin` is removed or replaced by the real staff inbox.
- [ ] A short privacy note explains what the forms collect and who sees it.
- [ ] The domain `glunztavern.com` points at the new site, and the http address forwards to https.
- [ ] The Google Business Profile, Toast, Tock and OpenTable listings all link to the same site and show the same hours.
