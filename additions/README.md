# Vedhra additions (17 Dec 2026)

`builds/` holds the three portal builds with an add-on layer. The layer is
`vedhra-additions.js` and `vedhra-additions.css`, injected into each HTML file
before `</body>` and `</head>`. It adds screens found missing in the 17 Dec gap
review. Nothing in the base app is removed or changed.

## What the layer adds

| Where | Addition |
| --- | --- |
| Admin · Intelligence | Admissions, Placements, Group cockpit, Monthly planning |
| Admin · People | Roles and access |
| Admin · Examination tabs | Seating, Invigilation |
| Faculty · Approvals | Paper approvals (department heads) |
| Faculty · sidebar | Accreditation (evidence requested from me) |
| Student · My progress tabs | Marks needed (grade calculator) |
| Student · sidebar | Documents link |
| All · sidebar footer | First-run preview, "Vedhra by Ken42" |
| All | IBM Plex Sans for KAI replies, IBM Plex Serif for insight text |
| All | Demo institution renamed from "Ken42 University" to "Sample University" |

All figures on the new screens are sample data, and most buttons only show a
confirmation. These screens should be rebuilt in `src/` as React routes.

## Still open

- "View as" has no Admissions Head or CIO / CDO role.
- KAI still uses first-person pronouns in about 450 places (the brand guide rules this out).
- Body text is mostly 14px; the brand guide asks for 16px.
- KenAccredit-style proof checks and Aarohan-style Explore filters are not built.
