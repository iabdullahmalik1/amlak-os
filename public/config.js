/*
  Email sign-in codes for the Amlak app and the Amlak team console.
  Deploy ops/AmlakOS-OTP.gs as a Google Apps Script web app and paste its /exec URL below.
  Until it is set, the team console uses the data room code service (same team list),
  and the Amlak app shows the code on screen as the arriving email.
*/
window.AMLAK_OTP_URL = "";
window.AMLAK_TEAM_FALLBACK_URL = "https://script.google.com/macros/s/AKfycbxr05ME2uKN71mpTHM-FkCVJOwW49lrazYCakKNFRBIGXr-5htl7jX5t9GIwfJr7uvW7A/exec";

/*
  Live chat between devices. Messages, photos and voice notes are encrypted in the browser
  (AES-GCM) and passed through an ntfy relay. The prototype uses the public ntfy.sh service.
  For a pilot, run Amlak's own ntfy server and set its URL here, with a private topic and key.
  Set AMLAK_RELAY_URL = "" to keep every conversation on the one device.
*/
// window.AMLAK_RELAY_URL = "https://ntfy.amlak.example";
// window.AMLAK_RELAY_TOPIC = "amlak-chat-pilot";
// window.AMLAK_RELAY_KEY = "change-this-shared-secret";

/*
  Voice and video calls. Calls connect browser to browser (WebRTC). The prototype finds the
  other person through the public PeerJS signalling service. For a pilot, run a PeerJS server
  and a TURN server inside Amlak's network and set the host here.
*/
// window.AMLAK_PEER_HOST = "peer.amlak.example";

/*
  Testing lab. Invited testers' screens, taps, task times, ratings and comments are sent here.
  Deploy ops/AmlakOS-Lab.gs as a Google Apps Script web app and paste its /exec URL below. Until it is set,
  each browser keeps its own events and the Testing lab in the admin panel shows only that browser.
  Optional: a PostHog project key (EU region) adds session recordings, funnels and A/B tests for the same testers.
*/
window.AMLAK_LAB_URL = "";
window.AMLAK_LAB_PROJECT = "amlak-os";
// window.AMLAK_POSTHOG_KEY = "phc_...";
// window.AMLAK_POSTHOG_HOST = "https://eu.i.posthog.com";
