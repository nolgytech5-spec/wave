# Contact Exchange

A private, mutual-consent number exchange. The visitor enters a phone number, optionally shares a Facebook profile URL, and captures a selfie. The owner must review the submission and capture their own selfie. Only after both agree are both phone numbers disclosed.

This repository contains code only. Configure OWNER_PHONE and ADMIN_KEY as private Render environment variables. DATABASE_URL is supplied by the Render Blueprint. Never commit real phone numbers, credentials, or visitor data.

The free Render PostgreSQL instance expires after 30 days. Export or move to an appropriate persistent database before expiry. The free web service may sleep when idle.

Run application tests with `npm test`. For actual deployment, start the server with the required environment variables.

Owner review automatically refreshes every five seconds when no camera draft is active. A visitor opens the owner's selfie explicitly; the server consumes it atomically and the browser clears it after three seconds or when the page is hidden. There is no reopen or download control, but screenshots and screen recordings cannot be guaranteed to be prevented. Visitor photos are available only through the authenticated owner dashboard; a save control and retention past review require separate affirmative visitor consent. Existing requests without that consent remain review-only.

The owner inbox displays live request counts, connection state, filterable cards and photo previews. It polls every five seconds while signed in and provides in-page alerts plus optional browser notifications (where supported, while the inbox remains open). The visitor polls awaiting requests every five seconds. Physical camera and device-level notifications still depend on the user's browser permissions.

New requests use a three-step exchange: owner selfie review, visitor approval, then Master Admin final approval. Separate unchecked options authorize early phone access for manual review and marketing contact only after approval. Consent is recorded by timestamp and may be withdrawn from the private request page; older records keep their original privacy and approval rules. The owner may manually mark an authorized number reviewed; the service does not verify SIM/phone ownership or send SMS codes. The marketing filter includes only approved requests that still opt in. No marketing messages are sent automatically.

Approved visitors now receive an audio-only, single-use number playback. The server assembles a WAV from locally generated generic female-voice digit samples, with a pause between digits. The full owner number is never included in the public HTML, visitor status JSON, or a WhatsApp link. Access is atomically spent before the response is sent, so interruption can consume playback; the visitor should start again if necessary. The audio has no normal save or repeat controls, but recording, transcription, or extraction of the audio cannot be prevented. Master Admin can cancel an authorized phone-review request with the reason "phone could not be confirmed"; the visitor receives an explicit correction notice and can start over. No SMS or automatic proof of phone ownership is claimed.
