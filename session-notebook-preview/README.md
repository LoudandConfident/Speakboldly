# Session Notes preview

The preview uses fictional appointments and saves to browser-local sample storage. It makes no requests to the live Clients service. Serve the repository (or a static directory containing this folder, the notebook modules and the Rubik font) and open `/session-notebook-preview/`.

The staged portal entry points are **Calendar → Shared session notes** and **SB Student Zone → My Session Notes**. The instructor entry coexists with the existing Session Notes PDF and email action. The Apps Script backend binds each note to a calendar appointment and a client ID, with separate coach and learner revisions. It keeps private entries and unpublished notes out of the other user’s response. Existing emailed PDFs are outside this archive.

For the eventual release, add `SessionNotebook.gs` to the existing Clients Apps Script project and place the following route after the parsed request and before the existing Learning Hub route in its installed Code.gs. The repository UnifiedCode already contains this change. Deploy the backend and verify an enrolled learner and an instructor account in staging before publishing the website.

```js
if (typeof sbSessionNotebookRoute === 'function' && data.action.startsWith('sessionNotebook')) {
  if (request.size > 80000) throw Error('Session notes are too long.');
  const notebook = sbSessionNotebookRoute(data);
  if (notebook !== null) return notebook;
}
```
