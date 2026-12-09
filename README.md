# ABO SAFMEDS phone app

This is a static, installable web app built from the 125 ABO Basic SAFMEDS cards.

## Put it on a phone

1. Host the contents of this folder at an HTTPS address using a static website host. The folder can also be uploaded from `ABOC_SAFMEDS_Phone_App.zip`.
2. Open the website once on the phone and wait for the cards to load.
3. On iPhone, open the URL in Safari, tap **Share**, then **Add to Home Screen**.
4. On Android, open it in Chrome, tap the menu, then **Install app** or **Add to Home screen**.

HTTPS hosting is needed for installation and offline caching. Opening `index.html` directly from a file will not enable those features.

## What it does

- Starts a shuffled 60-second SAFMEDS round.
- Shows one prompt at a time, then reveals the answer.
- Saves correct, missed, and recent-round counts in local browser storage.
- Lets the learner practice all cards, one domain, or previously missed cards.
- Caches the study app so it works offline after the first successful visit.

Progress stays in that browser on that phone. It is not uploaded or synchronized between devices. Anyone who can open the hosted website can use the study cards; the website itself has no account or private access control.

The cards are original study aids based on the [July 2026 ABO Basic handbook](https://drive.google.com/file/d/1EjE8GtE_jfLiGeA2x3zAPOroAOtF-T3a/view?usp=sharing). They cover spectacle dispensing for the ABO Basic exam and do not include NCLE contact-lens study material.
