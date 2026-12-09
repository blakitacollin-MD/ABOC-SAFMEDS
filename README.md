# ABO Basic Study phone app

This is a static, installable web app for ABO Basic spectacle-dispensing study. It contains 125 SAFMEDS cards and 125 original multiple-choice practice questions.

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
- Offers topic and domain filters for question practice, with 10-question, 25-question, and full-bank rounds.
- Gives immediate answer feedback and explanations, then saves missed questions for later review.
- Caches the study app so it works offline after the first successful visit.

## Question bank scope

The question bank contains 100 recall questions distributed across the ABO Basic scored-domain counts (25, 10, 20, 15, 20, and 10), plus 25 original application questions for additional practice. The additional application questions are not represented as a prediction of the exam's pretest items. Questions are independent study aids, not official ABO-NCLE exam questions. The app is for ABO Basic spectacle dispensing and excludes NCLE contact-lens content.

Progress stays in that browser on that phone. It is not uploaded or synchronized between devices. Anyone who can open the hosted website can use the study cards; the website itself has no account or private access control.

The cards and questions are original study aids based on the ABO-NCLE [Basic Exam Handbook](https://www.abo-ncle.org/ABONCLE/ABONCLE/Exam-Handbooks.aspx). They cover spectacle dispensing for the ABO Basic exam and do not include NCLE contact-lens study material.
