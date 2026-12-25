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
