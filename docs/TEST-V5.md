# Amlak OS v5: test report

Date: 30 November 2026. Build: the v5 commit on main, served with `vite preview`.

## Full pass

376 screens, 744 seconds, six at a time in headless Chrome: every role and screen in the platform views, every app screen for five personas, every team console module including the new CRM (home, contacts, pipeline, segments and a customer 360), phone sizes, the light theme and Arabic. On each screen the test records page errors, console errors, horizontal overflow, raw values such as NaN or undefined in the text, broken local images and blank screens, then clicks up to six visible controls and records any error they raise.

Result: 1 finding, the same one as v4. On the overseas investor's asset page at phone width in Arabic, one click raises "Failed to read the sessionStorage property: access is denied". It does not reproduce by hand and does not affect the page.

Sessions were written straight into local storage and the email code service was blocked, so no email was sent. The chat relay (ntfy.sh), call signalling (PeerJS) and Pexels footage cannot be reached from the test machine, so their connection errors were filtered out of this pass.

## Focused checks

| Area | What was checked | Result |
|---|---|---|
| Chat | Text, quick replies, attach menu, voice note recording and sending, auto reply, read ticks | Works |
| Calls | Voice call to Amlak Care: ringing, then the AI voice assistant answers with a greeting and a transcript | Works |
| CRM | Six tabs, customer 360, new contact with a pasted business card, routing to a manager | Works |
| Tokenization auto-fill | Download the sample term sheet PDF, import it back: 19 fields filled | Works |
| Stories, reels, community | Story viewer with reply bar and reactions, reels with captions and property card, community with polls and trending | Works |
| Public site, phone width | Scroll through all sections, no horizontal overflow | Works; flythrough shortened on phones |
| Footage and services in a real browser (JD's Chrome) | All 15 Pexels clips load (width, height, duration read), ntfy.sh answers 200, PeerJS signalling answers 200 | Works |

## Not yet tested

A call between two real devices on the deployed site, and chat between two devices, need the site deployed; open the app in two browsers and sign in as two people.
