# Activate First Steps in the Student Book

First Steps uses the enrolled General English Level 1 grant. The website hosts encrypted book, audio and activity files. Apps Script checks the grant and releases the key. The book does not use Google Drive.

1. In the existing Clients Apps Script project, add `StudentBookAccess.gs`. In `doPost`, immediately before routing `hubAccessSettings`, add the `studentBookAccess` branch from `UnifiedCode.gs`. Retain the existing Clients code, Script Properties and web app URL.
2. Confirm that the existing project has the enrollment-aware `sbHubVerifiedGrant` function. The reader requires a current grant that contains an active enrollment.
3. Add Script Property `SB_FIRST_STEPS_V1_KEY` with the release key from the private packaging output. Keep the key outside website files and source control.
4. Deploy a new version of the same web app. Open SB Student Zone with an enrolled Level 1 student account and verify First Steps appears. Open the book and try a passage, an Activity Book prompt and recording.

The card appears after the enrollment service reports the book available. Missing keys or enrollment checks keep it closed.
