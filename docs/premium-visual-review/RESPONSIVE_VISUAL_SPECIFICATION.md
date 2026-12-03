# EduNex — Responsive Visual Specification

Date: 24 November 2026 (Asia/Karachi).  
Status: **DESIGN PROPOSAL ONLY — IMPLEMENTATION NOT AUTHORIZED**. Existing P3 remains protected.

## Status

This is a layout prescription, not test evidence. Do not launch a browser, preview, build or test under this package. Browser isolation remains blocked and requires separate Owner decisions/authorization.

| Width | Header/hero | Cards and media | Pricing/contact |
| --- | --- | --- | --- |
| 320px | Disclosure menu; 34px headline candidate; copy/CTA/status before art | Single column; no inset overlap; remove nonessential preview sidebar; 16px gutters | Stacked tiers and utility links; text wraps without clipping |
| 390px | Same reading order; 36–38px headline candidate | One column; simple product frame; 20px gutters | Full-width controls where useful, no fake form |
| 768px | Collapsed nav unless full content comfortably fits; 42px headline | Two supporting cards when readable; product/editorial splits usually stack; 24px gutters | One-column tiers by default; comparison as labeled blocks |
| 1024px | Full nav only if all actions fit at normal/zoomed text; 44–48px headline | 7/5 hero only when preview remains readable; 32px gutters | Three tiers only if copy fits; otherwise stack; contact 7/5 if usable |
| 1280px | Horizontal nav; 48–52px headline; balanced hero | 1240px max container, 40px gutters; mixed wide panels and compact grid | Three proposed tiers; non-overflowing descriptions |
| 1440px | Same capped content, more surrounding space | Centered container with about 100px side space; no inflated type for empty area | Same information density as 1280px |

These target widths do not silently remove prior requested 360/1920px checks; reconcile the final execution matrix in the separate browser authorization.

## Reflow and content rules

Use intrinsic grids and minimum-width safeguards, not body-level overflow hidden. Allow long headings, URLs/labels and status text to wrap. Essential information cannot disappear behind a crop, horizontal-only table or closed disclosure. Illustrations simplify at smaller widths; actual product controls must not shrink into a misleading miniature.

Preserve logical DOM order even when an editorial split alternates visually. Remove decorative overlaps before they obscure text or enlarge scroll width. Reserve media aspect ratios to reduce layout movement. Optional raster sources need approved derivatives and responsive sizing, not uncontrolled downloads.

At actual browser zoom 200%, check navigation, headings, buttons, disclosures, pricing explanation and account shell. DPR2, CSS scaling, pinch scaling and a smaller viewport are not equivalent evidence. If actual zoom cannot be controlled/verified, report blocked.

## Themes, interaction and accessibility

Evaluate both real application themes using existing theme control/state; emulating OS color scheme alone does not prove the app theme. Check normal/selected/hover/focus statuses and focus outline visibility on adjacent backgrounds. Labels must not rely on color. Keep 44px target design for controls, visible focus and meaningful icon/button names.

Keyboard plan: skip link, logo, navigation/actions, theme/menu, main content links, pricing informational buttons and FAQ in a logical sequence. Mobile menu Escape should close and return focus; route navigation should not strand focus in hidden content. Do not invent a modal focus trap unless the chosen menu pattern actually requires one.

Reduced motion: no autoplay, content remains available without reveal, remove optional movement and preserve state feedback. Forced-colors/high-contrast behavior is a recommended future check, not a current pass.

## Future acceptance evidence

For each approved width/theme record genuine screenshot, exact viewport/zoom, route/scenario and source/artifact version; measure page scrollWidth versus clientWidth; inspect text/control visibility and keyboard behavior. Record actual console errors, allowed/blocked traffic and unexpected failures under the approved isolation boundary.

Do not infer runtime success from CSS declarations or build success. A product screenshot does not establish network containment, tenant isolation or backend authorization.


No implementation, asset generation, installation, browser, build, test or provider execution occurred. H1/H2 remain OPEN. P1-C remains stopped.
