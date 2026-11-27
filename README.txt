GROUNDWORK PRO — iPHONE-FIRST STARTER

This is a first interactive prototype, not a production-ready business system.

CURRENT FEATURES
- iPhone-friendly five-tab interface: Home, AI Assistant, Clock, Bids, Jobs
- Bid calculator using target profit margin: price = cost / (1 - margin)
- Job records with address, status, notes and up to five photos
- Job-specific time clock and saved time entries
- Starter assistant that summarizes records saved in this app
- Local browser storage and basic offline caching

IMPORTANT LIMITATIONS
- Records are stored only in the browser/device where entered. There is no cloud sync yet.
- The assistant is a demo rules-based assistant, not connected to a real AI model.
- The time clock is a prototype and does not guarantee reliable tracking after the browser is closed.
- No authentication, employee permissions, backups, invoice/payment processing, or accounting integration yet.
- Do not use this prototype as the only copy of real business records.

HOW TO OPEN ON IPHONE
A PWA must be served from a secure HTTPS address to install reliably. The easiest next step is to publish this folder to a private HTTPS host, then open the link in Safari, tap Share, and choose Add to Home Screen.
You cannot install the folder directly from the iPhone Files app as a full PWA.

NEXT PRODUCTION STEPS
1. Set up secure sign-in and cloud database/storage (e.g. Supabase).
2. Sync records and photos between iPhone and Windows.
3. Add a real hybrid AI service with local Windows model and cloud fallback.
4. Add approval workflows for customer messages and financial changes.
5. Add reliable background time tracking, backups, audit history and export.
