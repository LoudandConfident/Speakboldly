# Interpret Boldly Phase 1

The public entry remains at `/literatespace/interpret-boldly/` within Speak Boldly. It provides the landing page, interpretation information, industries, disclosures, FAQs, five-step quote requests and corporate partnership enquiries. A quote request never creates a booking.

The live-compatible intake uses the existing Speak Boldly consultation action. It generates a reference, saves the request in the existing private **Instructor requests** Sheet, and notifies the Speak Boldly contact address. No public service or language pair is presented as available without an approved catalog entry.

## Dedicated interpretation workflow

The dedicated queue, tracking code validation, configurable service and FAQ catalog, private preparation uploads, status audit and client confirmation are implemented in `google-sheets/clients/InterpretBoldly.gs`, with browser entry points in `interpret-boldly-page.js` and `interpret-boldly-admin.js`. They activate when the existing Clients Apps Script deployment exposes the tested `interpretSettings` action. Before deploying, add the new file and the Interpret routing branch from `UnifiedCode.gs` to the current private project, keeping its existing authentication, script properties, and deployment URL. The feature uses the existing Clients spreadsheet ID. It creates the **Interpret requests** Sheet on first intake and **Interpret settings** when first configured by an authenticated owner. Enable file collection only after verifying the private folder is owner-restricted and the retention policy is agreed.

Production verification includes a controlled quote request, confirmation delivery, independent client tracking, owner-only status edits and authorization of private materials. The site uses the existing consultation flow until these endpoints are deployed. Live pricing, quotable staff, published language pairs and regulated services require operational approval.

## Subsequent phases

Itemized quotations and their acceptance, dedicated client and interpreter accounts, booking and scheduling, invoicing and payments, protected messages, and authorized AI document assistance remain later phases. The public page does not advertise these as working workflows.
