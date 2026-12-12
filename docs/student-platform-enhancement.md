# Speak Boldly student activity release

- The interactive calendar is inside Daily Challenges. It has week and month views, Cairo dates, historical missions and progress based on the three checked practice exercises. Device-level completion works without a back-end migration.
- Voice Lab has one five-page Shadowing Studio activity. Both accents use the same selected lesson model: listen, phonetics, connected speech, timed recording, and replay with an editable browser transcript and lesson advice. Easy allows 30–60 seconds and Hard allows 2–3 minutes. Transcription relies on browser support and permission. Audio stays in the tab and is cleared on exit.
- Story Room has a single serial per scheduled month, with two illustrated scenes released each story week. Weeks open on days 1, 8, 15 and 22 in Cairo time. Easy and Hard share the images and plot. Learners can write and/or record their summaries, and can choose whether to play the original soundtrack. December 2026 and January 2027 are authored. Future serials require new entries in `studio-monthly-story.js` with matching images and audio.
- Studio no longer shows practice history, CEFR selectors or Practice/Challenge modes. Roleplay scenarios remain accessible with an Easy or Hard choice.
- The Apps Script learning-progress module remains available for future integration. The published calendar currently uses browser storage.

## Main files

- Daily Challenges and dashboard: `daily-mission.js`, `daily-dictation.js`, `learning-progress.js`, `student-assessment.js`.
- Studio: `studio-preview.js`, `studio-room-activities.js`, `studio-shadowing-flow.js`, `studio-monthly-story.js`, `studio-activity-tools.js`, and `learning-activities.css`.
- Tests and media: `monthly-studio.test.mjs`, `learning-progress.test.mjs`, `audio/studio/`, and `images/studio/monthly/`.
