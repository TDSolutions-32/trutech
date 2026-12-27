# Truly Digital Solutions (TruTech) website

Static site for Truly Digital Solutions, LLC — Jacksonville, NC.

## Editing
Pages are generated. Edit `_src/pages/*.html` (shared header, footer, CTA and icons live in `_src/build.py`), then run:

```bash
python3 _src/build.py
```

Commit the regenerated root `.html` files. GitHub Pages serves the repo root; Jekyll skips the `_src/` folder automatically.

The homepage (`index.html`) is the TruTech Futures page. Edit `_src/home/index.html`, then run the same build. The former homepage is `_src/pages/business.html`.

The sign-up forms on the homepage send to the Apps Script inside the "TruTech Futures Sign-ups" Google Sheet, which saves each entry and emails an alert. A copy of that script is in `_src/signup-backend.gs`; changes must be made in the Sheet (Extensions > Apps Script) and redeployed.

## Student page
`students.html` is built from `_src/student/index.html` (page and sign-up form) `_src/student/game.js` (the coding levels) and `_src/student/world.js` (the 3D city; `letters.json` holds the WAKE UP letter shapes). After changing the game, bundle it and rebuild:

    npm i three@0.170 esbuild
    npx esbuild _src/student/game.js --bundle --minify --format=esm --target=es2022 --outfile=assets/student-game.js
    python3 _src/build.py

## Level Up page (ages 18 to 28)
`levelup.html` is built from `_src/level/index.html` (page and sign-up), `_src/level/level.js` (the four job missions) and `_src/level/world.js` (the 3D world). Pay figures come from the BLS Occupational Outlook Handbook (May 2025); check them once a year. After a change:

    npx esbuild _src/level/level.js --bundle --minify --format=esm --target=es2022 --outfile=assets/levelup.js
    python3 _src/build.py

## Homepage city
The 3D city on the homepage is `_src/home/city.js`. After changing it, bundle it and rebuild:

    npx esbuild _src/home/city.js --bundle --minify --format=esm --target=es2022 --outfile=assets/home-city.js
    python3 _src/build.py

## Donation page
`give.html` (trutech.us/give) comes from `_src/give/index.html`. QR codes on the TV ad and flyers point to it, so keep that address working. The PayPal link is `DONATE` in `_src/build.py`; change it there and rebuild to update the homepage and the donation page together.
