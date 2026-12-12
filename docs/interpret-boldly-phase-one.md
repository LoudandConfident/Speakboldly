# Interpret Boldly Phase 1

The public entry remains at `/literatespace/interpret-boldly/` within Speak Boldly. It provides the landing page, interpretation information, industries, disclosures, FAQs, five-step quote requests and corporate partnership enquiries. A quote request never creates a booking.

The live intake generates a reference and private tracking code, saves requests to the private **Interpret requests** Sheet, and sends notifications through the existing Clients deployment. No public service or language pair is presented as available without an approved catalog entry.

## Dedicated interpretation workflow

The dedicated queue, tracking code validation, configurable service and FAQ catalog, private preparation uploads, status audit and client confirmation are implemented in `google-sheets/clients/InterpretBoldly.gs`, with browser entry points in `interpret-boldly-page.js` and `interpret-boldly-admin.js`. The code runs on Clients deployment version 83 with private uploads enabled. The **Interpret settings** sheet stores public catalog settings and a private, owner-only preparation folder. The server checks the folder’s privacy both when enabling uploads and each time it accepts an attachment. The deployment check verified that public settings advertise tracking and uploads, and that invalid tracking codes and unauthenticated admin requests are rejected.


## Subsequent phases

Itemized quotations and their acceptance, dedicated client and interpreter accounts, booking and scheduling, invoicing and payments, protected messages, and authorized AI document assistance remain later phases. The public page does not advertise these as working workflows.
