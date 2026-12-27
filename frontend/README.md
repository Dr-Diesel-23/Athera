# EnviroPulse AI

An environmental monitoring demo with a public website and an interactive workspace.

## Start on Windows

Install Node.js 20.19+ or 22.12+ and open PowerShell in this folder.

```powershell
npm install
npm run dev
```

Open the address printed in the terminal. The workspace is available from the home page.

For a production build and local server

```powershell
npm run build
npm start
```

Open http://127.0.0.1:4173. Set PORT and HOST if needed. The included Node server serves the built site and handles contact requests. A static-only host needs a separate implementation of POST /api/inquiries.

## What is included

- Responsive public pages, case studies, five FAQs, contact and confirmation pages, breadcrumbs and a custom 404.
- Squash feedback, magnetic links, sliding pills, velocity tilt, an origin-aware mobile menu, expandable search, loading placeholders, submission progress and scroll reveals.
- Workspace controls, CSV export, a hold-to-reset control with a keyboard-accessible confirmation dialog, and light and dark modes.
- Per-page titles and descriptions, social sharing image, structured geographic information and robots.txt.

## Before publishing

Set SITE_URL to the full public origin before building, for example

```powershell
$env:SITE_URL = 'https://your-domain.example'
npm run build
npm start
```

This adds absolute social image URLs and canonical links to the built pages. Configure HTTPS and a suitable hosting environment for public deployment.

The workspace uses simulated data. Case studies are illustrative. Map links open real places and their public location reviews, which are not EnviroPulse customer testimonials. Replace the examples with verified case studies and permissioned customer reviews when available. The two-business-day response target is an example and should be confirmed before publication.

Contact requests are stored as newline-delimited JSON in data/inquiries.ndjson on the server. Set INQUIRY_FILE to a private persistent location to change the path. No email is sent. Restrict access to this file, establish a retention policy and connect your actual support workflow before accepting public submissions. The basic in-memory rate limit is intended for local use. Public hosting needs appropriate abuse protection and a durable storage strategy.
