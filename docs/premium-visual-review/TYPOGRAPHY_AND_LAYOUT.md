# EduNex — Typography and Layout Specification

Date: 24 November 2026 (Asia/Karachi).  
Project: `C:/Users/ALAM PC/OneDrive/Documents/LMSs/my-lms`.  
Status: **DESIGN PROPOSAL ONLY — IMPLEMENTATION NOT AUTHORIZED**. Existing P3 remains protected.

## Local typography strategy

Reuse the current Aptos, Segoe UI, system-ui, sans-serif stack. No font download, font package or external CDN. Differences among installed fonts remain a future visual-validation concern. Use 400/500/600/700 weights; avoid reliance on a proprietary display face or artificial ultra-heavy styling.

| Style | 320–390px | 768–1024px | 1280–1440px | Line height |
| --- | --- | --- | --- | --- |
| Homepage headline | 34–38px | 42–48px | 48–52px | 1.12–1.18 |
| Inner-page headline | 32–36px | 40–44px | 44–48px | 1.15 |
| Section heading | 26–30px | 32px | 34–38px | 1.2 |
| Card heading | 20px | 20–22px | 22px | 1.3 |
| Lead copy | 17px | 18px | 18px | 1.65 |
| Body | 16px | 16px | 16–17px | 1.65–1.75 |
| Supporting/status text | 14px | 14px | 14px | 1.55 |
| Decorative-only caption | 12px minimum candidate | 12px | 12px | 1.5 |

Essential product availability and pricing limitations are supporting text, never decorative captions. Product illustrations may simplify detail, but must not shrink essential statements into unreadable microtype.

Keep the approved headline unchanged unless the Owner explicitly approves new wording. Its length requires moderate size and flexible wrapping. No forced desktop line breaks reused on small screens. Use letter spacing around -0.03em to -0.045em for display text; ordinary body text remains neutral.

## Spatial system

Max container 1240px. At 1440px use centered 100px side space; at 1280px use approximately 40px. At 1024px/768px use 32px/24px gutters; at 390px/320px use 20px/16px. These are layout targets, not verified measurements.

Spacing scale: 4, 8, 12, 16, 24, 32, 48, 64, 80, 96px. Cards use 24–32px padding desktop and 20–24px mobile. Major sections use 80–96px vertical spacing desktop, 56–64px tablet and 40–48px mobile. Supporting text is generally limited to 55–68 characters per line.

Use a 12-column desktop composition, 8-column tablet and 4-column mobile vocabulary implemented with existing CSS Grid/Flexbox. Not every section needs a visible grid/card. Alternate 7/5 hero, 5/7 product feature, full-width product evidence and narrow editorial prose. Limit long text columns to about 680px.

## Media and alignment

Hero product composition: 5:4 target frame. Supporting product crops: 16:10; solution editorial art: 4:3; optional portrait/editorial photography: 3:2. Preserve explicit aspect ratios and responsive width to reduce layout movement. Do not crop essential UI, captions or availability labels.

Use 16px card radius, 24px showcase radius, 10–12px button radius and a consistent 1px border vocabulary. Depth should use one shadow family, not different shadows on every card. Center only short introductions; longer explanations remain start-aligned.

## Accessibility and implementation limits

Do not set fixed-height copy blocks that truncate translated/zoomed text. Use minimum-width safeguards and appropriate word wrapping rather than hiding horizontal overflow. At actual 200% browser zoom, test reflow, navigation and access to content later; no success is claimed now.

Scope later changes to the existing marketing stylesheet and appropriate marketing main region. Preserve auth-specific layout rules, theme state, workspace styles and all routes. See [responsive specification](RESPONSIVE_VISUAL_SPECIFICATION.md).


H1/H2 remain OPEN. P1-C remains stopped. No application, asset generation, browser, build, test, provider integration or deployment is authorized by this document.
