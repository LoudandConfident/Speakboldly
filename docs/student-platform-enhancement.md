# Student platform enhancement

## Completed

- The Learning Hub has a Cairo-time calendar with week and month views, today’s date, completed learning days, and details for the selected date. Enrolled students can connect their existing account to see their own scheduled sessions, assignments, and deadlines.
- Daily Challenges keep their existing content and sequence. The mission calendar supports past dates and displays upcoming, missed, incomplete, and completed missions. Checking the choice, correction, and dictation activities completes the mission. The dashboard and mission calendars use the same record.
- Voice Lab includes an interactive 44-sound British English chart, isolated synthetic pronunciation samples, mouth-position diagrams, example words and minimal pairs, and guidance for common difficulties among Arabic-speaking learners. It also includes level-specific shadowing dialogues and monologues, connected-speech exercises, a timed speaking prompt, and two-take playback and review. The original daily voice adventure is still available within the timed-speaking activity.
- Roleplay Room has 12 photographed scenarios with goals, roles, CEFR ranges and durations. Learners can type or dictate a reply, use the guided conversation, or opt into the existing on-device model on supported devices.
- Story Room has six illustrated activities, a branching adventure, a reorderable picture sequence, and the existing two-day rotation for retelling. It offers a revision checklist with observations drawn from the learner’s text and optional on-device feedback on grammar, vocabulary, sentence structure, coherence, and tense.
- Studio shares Practice and Challenge modes, CEFR choices, completed-activity history and Learning Hub progress. Guest progress stays on the device. Signed-in account progress contains completion metadata only. Recordings and drafts clear when learners leave an activity. The optional browser transcription control identifies that the browser may use its online recognition service.

## Affected files

| Area | Files |
| --- | --- |
| Dashboard and Daily Challenges | `student-assessment.js`, `learning-progress.js`, `learning-activities.css`, `daily-mission.js`, `daily-dictation.js`, `hub-level-access.js` |
| Studio menus and activities | `studio-preview.js`, `studio-room-activities.js`, `studio-activities-data.js`, `studio-activity-tools.js`, `studio-phonetics.js`, `studio-conversation.js`, `studio-roleplay-view.js` |
| Protected account API | `google-sheets/clients/LearningProgress.gs`, `google-sheets/clients/UnifiedCode.gs` |
| Page entry points | `feature-loader.js`, `learning-hub-entry.js`, `student-portal.js`, and the home, Learning Hub, Daily Challenges, Studio and Student Portal HTML entry points |
| Protected account, calendar and asset checks | `learning-progress.test.mjs` |
| Media | `audio/studio/ipa/`, `images/studio/scenarios/`, `images/studio/activities/` |

The IPA clips were synthesized with eSpeak NG for this release. The illustrated story activities and realistic roleplay photographs were generated for the platform.

## Release dependencies

The production Apps Script is a separately managed Clients project. Add `LearningProgress.gs` and the `studentLearningProgress` action branch to its current `doPost` while preserving the current enrollment verifier, project settings, and existing web app deployment URL. The API requires the existing enrollment-aware `sbHubVerifiedGrant` and `sbHubEnrolledClients` functions. The account endpoint was tested against isolated sheet and grant fixtures. Before publication, verify with two authorized test accounts that one account’s progress, sessions, and deadlines are inaccessible to the other. Check an account on a second device after completing a mission on the first.

The account API reads appointments from the existing `Sessions` sheet. Put instructor-assigned dates in the private `Learning assignments` sheet with the columns **Student ID**, **Title**, **Assigned date**, **Due date**, and **Status**. Dates may be Sheet dates or ISO dates. Rows with status `cancelled` are ignored. The API creates `Learning progress` on the first verified write. The preview has no production assignment data.

Microphone features require browser support and user permission. Model playback uses the device’s English voice for passages. Optional on-device coaching needs WebGPU and the existing WebLLM model download. The deterministic exercises, conversation, revision checklist and IPA recordings work independently of that model. Real-device microphone, speech recognition, and optional model execution still need production-device verification.

The legacy mission-library test expects mission numbering to begin at 1 for every level on the same date. It already fails on the unchanged level-offset logic. The supplied missions and their sequence were preserved.
