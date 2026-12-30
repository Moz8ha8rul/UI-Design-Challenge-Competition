---
name: civic-ui-ux-pro
description: Impeccable + UI/UX Pro design discipline enforcing Hick's Law, ruthless visual simplicity, authentic geographic/civic data, warm cohesive surfaces, and effortless usability for everyday Bangladesh citizens across desktop and mobile.
---

# Civic UI/UX Pro — Impeccable & Hick's Law Design System

Use this skill whenever designing, auditing, or polishing citizen-facing government and civic interfaces (HTML/CSS/JS or Figma).

## 1. Hick's Law — Minimize Decisions Per Screen
Decision time grows logarithmically with every extra choice. Design so a first-time visitor on a budget smartphone finishes their task in **under 15 seconds**:
- **Max 4 Primary Task Tiles above the fold:** Group top citizen actions into 3–4 obvious, plain-language choices with generous touch targets (`>= 48px`).
- **One Hero Focus:** One headline, one search bar, one personalization control, and one compact status box. Never duplicate the same shortcuts across 3 different rows above the fold.
- **Progressive Disclosure:** Default long lists (road works, notices, directories, secondary government widgets) to **3–4 scannable items** or clean **tabs**, expanding only when asked.
- **One Primary CTA Per Region:** Every section gets at most one filled Emerald primary button; all secondary actions use quiet outline or text buttons.

## 2. Impeccable Visual Craft — Zero Boxy Clutter
- **Warm Cohesive Surfaces (No Stark White-Box Stacking):** Pair Warm Limestone (`#F5F6F2`) page backgrounds with soft hairline borders (`rgba(15, 23, 42, 0.08)`), subtle Sage-Stone recessed panels (`#EEF2EE`), and crisp elevated cards—avoid thick 4–5px colored borders or noisy wallpaper behind dense reading areas.
- **Semantic Color Restraint:**
  - **Civic Emerald (`#006A4E` / `#064E3B`)**: Brand anchor & primary actions.
  - **Crimson (`#B91C1C`)**: Strictly reserved for real emergencies (`16106`, `999`) and **Full Road Closures**.
  - **Amber (`#B45309`)**: Lane closures & advisories.
  - **Neutral Slate**: Everything else.
- **Icon Discipline:** Use one consistent family of thin-stroke (`1.8–2px`) monochrome SVG icons in navigation, tiles, and metadata. Avoid mixing random colorful emojis inside structured controls.
- **Zero Hard-Coded Inline Hacks:** Keep layout, color, and spacing inside CSS design tokens—never scatter raw inline `style="..."` colors or widths across templates.

## 3. Geographic & Civic Authenticity
- **Never Ship Fake or Distorted Maps:** Do not draw approximate colored trapezoids or arbitrary polygons pretending to be real city boundaries. When exact vector GeoJSON boundaries are unavailable, present clean **searchable Zone/Ward cards + verified official statistics + direct Google Maps links** for every office and corridor.
- **100% Official Completeness Without Clutter:** Retain every required official portal capability (National Portal link, Leadership, Notices/Tenders/Orders, Campaigns, 8-Department Directory, e-Services, National Anthem, Innovation, Investment, Emergency 23 Hotlines, a2i/Gov attribution) via clean tabbed disclosure rather than an overwhelming 12-widget sidebar.

## 4. Accessibility & Bilingual Parity (BN / EN)
- Full instant switching between **Bengali (`Hind Siliguri`)** and **English (`Plus Jakarta Sans`)** with zero untranslated leaks.
- **WCAG 2.1 AA default + AAA High Contrast mode**, keyboard focus rings, compact `Aa` accessibility popover, and thumb-friendly mobile bottom navigation (`<= 768px`).
