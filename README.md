# Dhaka North City Corporation (`dncc.gov.bd`) — Civic UI Redesign
### a2i UI Design Challenge 2026 Submission (`challenge.gov.bd`)

A modern, citizen-first, **WCAG 2.1 AA / AAA accessible** bilingual redesign of the **Dhaka North City Corporation (DNCC)** portal, built with a cohesive **Civic Emerald & Warm Limestone** design system in **Figma** and paired with a zero-dependency interactive web prototype.

- **Figma Design File (Editable Auto Layout, Variables, Components & 4 Challenge Screens):**  
  https://www.figma.com/design/HNS4glNyry0UClY2GrVI6y
- **Original Site Audited:** https://dncc.gov.bd/

---

## 1. UX Audit of Legacy `dncc.gov.bd` (Key Problems Solved)

| Legacy Pain Point | Redesign Solution |
| --- | --- |
| **3 stacked promotional popups** block entry on load | Zero blocking popups; time-sensitive campaigns (Vitamin A+, Daily Waste Cleared `3,627 MT`, Air Quality/Heat) move into a calm **Live Civic Telemetry** panel |
| **21 top-level nav items** + overlapping office dropdowns | Consolidated into **5 clear navigation links** (`সেবাসমূহ`, `নোটিশ ও দরপত্র`, `স্বাস্থ্য ও ডেঙ্গু`, `অঞ্চল ও ওয়ার্ড`, `প্রশাসন`) + unified live service search |
| **Broken English toggle (`500` error)**, typos & untranslated notices | Instant zero-reload **Bangla / English (`বাংলা | EN`)** switching with complete, typo-free translations |
| **Neon-green/gold `<marquee>`** & 15-box nested grid + 10+ sidebar widgets | Clean 6-card **Core Citizen Services** grid with transparent SLAs, plus tabbed **Notices / Tenders / Orders / News** |
| **Floating accessibility widget overlapping hotlines (`16107`)** | Dedicated sticky **Section 01 Utility & Accessibility Bar** (`Skip to Content`, `A-/A/A+`, **WCAG AAA High Contrast**, **Reading Guide**) and non-overlapping **24/7 Emergency Strip** (`16106`, `999`, `333`, `102`, `109`, `106`, `1098` + searchable All-23 modal) |

---

## 2. Architecture & Deliverables

### 6-Section Homepage Blueprint
1. **`01 · Utility & Accessibility Bar`** — Sticky WCAG strip + 5-link civic header + `16106` hotline + Citizen Login
2. **`02 · Hero & Smart Service Search`** — Instant service finder, popular quick chips, and live civic telemetry
3. **`03 · Core Citizen Services`** — 6 actionable citizen cards (e-Revenue/Holding Tax, Trade License, Birth & Death Reg., Dengue & Urban Health, Smart Graveyard & Community Halls, Waste/Road/GRS)
4. **`04 · Notices, Tenders & Zone Finder`** — Tabbed official notice board (`PDF`) + interactive DNCC Zones 1–10 office directory + AQI/Heat dashboards
5. **`05 · Governance & Transparency`** — Institutional leadership directory + Citizen Charter, Budget/SGI 2030/e-GP, RTI/NIS, and Acts/APA
6. **`06 · Emergency Strip & Footer`** — High-contrast 24/7 hotlines + 4-column structured civic footer

### Required 4 Challenge Screens (+ Bonus Citizen Login)
- **Screen 01:** Homepage — Desktop (`1440px`) → [`index.html`](./index.html)
- **Screen 02:** Homepage — Mobile (`390px`) → [`index.html`](./index.html)
- **Screen 03:** Citizen Services Hub & e-Revenue — Desktop (`1440px`) → [`services.html`](./services.html)
- **Screen 04:** Citizen Services Hub & e-Revenue — Mobile (`390px`) → [`services.html`](./services.html)
- **Bonus Screen 05 & 06:** Citizen Login (`myGov` & `e-Revenue`) Desktop & Mobile → [`login.html`](./login.html)
- **4-Screen Presentation & PDF Export View:** [`showcase.html`](./showcase.html)

---

## 3. Design System Tokens (WCAG Verified)

- **Primary Brand:** `brand/900` `#064E3B` (10.1:1 AAA), `brand/700` `#006A4E` (6.48:1 AA+)
- **Emergency Accent:** `accent/crimson-700` `#B91C1C` (6.47:1 AA+)
- **Typography:** `Hind Siliguri` (Bengali) + `Plus Jakarta Sans` (English & Numerals)
- **Touch Targets:** Minimum `44px × 44px` on all interactive controls (`WCAG 2.5.5`)

---

## 4. Run Locally

Open `index.html` directly or serve the folder with any static server:

```powershell
python -m http.server 8080
```

Then visit `http://localhost:8080/index.html`, `http://localhost:8080/services.html`, `http://localhost:8080/login.html`, or `http://localhost:8080/showcase.html`.
