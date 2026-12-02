# Microsoft Store listing (plan A)

The Partner Center text for Write It Down 1.0 (Store ID `9NLT40BW37C7`, identity in `STORE.md`). The captain chose
plan A on 2026-11-30: a free download, three free writing sessions in the app, then a one-time licence bought on
writeitdown.app through Stripe and shared with the Mac app. No Microsoft in-app purchase is used; Store policy 10.8.7
allows a non-game PC app to process payments through a secure third-party processor. Every sentence below states a
fact the shipped build does; check it against the code before a submission changes it.

## Product name

Write It Down

## Short description (store tile, 100 characters at most)

A writing timer that deletes your draft if you stop typing for 8 seconds. Forward only.

## Description

Free to download. Your first 3 writing sessions are free. After that, a one-time $4.99 license from writeitdown.app
unlocks the app on 2 computers, Mac or Windows, with a 14-day refund. No subscription. No in-app purchase.

Write It Down is a forward-only writing timer for people who get stuck rewriting their first sentence.

How a session works:
- Pick 1, 5, 10, 20 or 30 minutes, and how long a pause may last: 5, 8 or 12 seconds.
- Type. Deleting, pasting, cutting and undoing are blocked until the timer reaches zero.
- Stop typing and a warning counts down 3, 2, 1. Keep going and it clears. Stay silent and the draft is deleted.
- Reach zero and the draft is yours: copy it out before you leave.

What it does not do:
- Your draft stays in memory. The app never saves or uploads what you write.
- No account, no sign-in, no analytics.

Chinese input through the Microsoft IMEs is supported; composing a word counts as typing.

## Features (one per line, at most 20)

Forward-only writing: delete, paste, cut and undo are blocked
A countdown warning after a pause, then the draft is deleted
1, 5, 10, 20 and 30 minute sessions
5, 8 or 12 second pause limits
Copy your finished draft when the timer reaches zero
Nothing you write is saved or uploaded
Light and dark paper that follow Windows

## URLs

- Privacy policy: https://writeitdown.app/privacy.html#windows
- Website: https://writeitdown.app/
- Support contact: https://writeitdown.app/support.html (contact@trefoilstudio.com)

## Category and age rating

- Category: Productivity.
- IARC questionnaire: no violence, sexual content, language, gambling, user-generated content shared with others,
  location sharing or in-app purchases of digital goods through the Store. Expected rating: suitable for all ages
  (IARC 3+). Buying the licence opens Stripe's hosted checkout in the default browser, outside the app; the
  questionnaire's purchase question is answered for that link.

## Restricted capability: runFullTrust

Write It Down is a classic Win32 desktop program (Go with the mygo/CrychicUI toolkit) packaged as an MSIX, so it
declares runFullTrust as every packaged desktop app does. It does not read or write the user's documents: the draft is
held in memory only and is discarded when the session ends. It writes one small settings file (the default session
length and pause limit), keeps its licence token, order number and trial counter in the Windows Credential Manager,
contacts only https://licenses.writeitdown.app to activate and check a licence and to start a checkout, and opens the
default browser for Stripe's hosted checkout.

## Notes for certification

- Starting a session is free: choose a length on the first screen and press Begin. Three sessions run without a
  licence; a session is spent by its first keystroke.
- After the third session the activation card asks for a license key. Buy asks https://licenses.writeitdown.app for a
  Stripe hosted checkout and opens it (https://checkout.stripe.com/...) in the default browser; if the service cannot
  answer, it opens https://writeitdown.app/mac.html instead. The tester does not need to buy anything to review the
  writing room.
- The draft deletes itself after a pause by design (the product's rule), not by a fault. Press Esc twice to leave a
  session.
- Requirements: Windows 11 (MinVersion 10.0.22000.0), x64.

## Screenshots

Four to five PNGs, 16:9, at least 1366 x 768, from the 1.0 build on real Windows: the picker, the room while writing,
the warning countdown, the stopped screen, and the kept draft, light and dark, 1680 x 945. Produced on vivobook-1 by `scripts/mkstore.py` (its header has the command); the window capture is cropped to its content.
