# EduNex — Card and Component Visual Specification

Date: 24 November 2026 (Asia/Karachi).  
Status: **DESIGN PROPOSAL ONLY — IMPLEMENTATION NOT AUTHORIZED**. Existing P3 remains protected.

## Shared grammar, varied composition

Use the existing marketing system and semantic tokens. Conceptual names below describe responsibilities, not new component files. Prefer page-local helpers within existing approved paths when reuse warrants them. No UI library, icon pack or new source path is approved.

| Pattern | Composition | Appropriate content |
| --- | --- | --- |
| Feature panel | Wide 5/7 or 7/5 split with readable product frame | Course authoring/student learning |
| AI pair | Two distinct panels: draft sheet and context/explanation flow | AI Course Creator vs Tutor |
| Capability tile | 24px icon, concise heading/body, status label and useful link | Supporting LMS tools |
| Audience section | Editorial image/copy composition, alternating at desktop | Solutions; not six identical cards |
| Workflow card | Ordered nodes, one connective motif, no fake controls | Create/review/learn sequence |
| Showcase frame | Neutral browser/device surround and visible evidence label | Genuine sanitized capture or clear concept |
| Pricing card | Audience, unpublished price, proposed scope and real link | Informational three-tier pricing |
| FAQ row | Clear question, disclosure indicator and readable answer | Native details/summary where suitable |
| Benefit block | Typographic statement with small evidence/example | Replace unverified testimonials |
| Information panel | Calm status surface, concise message and existing destination | Contact unavailable/planned services |

## Geometry and type

Default radius 16px, showcase 24px, controls 10–12px. Border 1px; card padding 24–32px desktop and 20–24px mobile; internal gaps 12/16/24px. Product media generally 16:10; audience art 4:3. Use natural content height and shared row alignment, not clipped equal-height text.

One shadow family with shallow and showcase variants. Proposed light showcase shadow: low-opacity navy; dark showcase uses restrained black shadow plus visible border. No persistent glow on every card. Avoid nested cards within cards unless the inner region is a real product illustration.

Heading 20–22px, body 16px, status 14px. Lucide icons at 24px with consistent stroke approximately 1.6–1.8. Tiny decorative device controls must be clearly noninteractive; do not use button elements for fake actions.

## Button and navigation system

Primary: existing LMS exploration. Secondary: features or existing public page. Text links: descriptive specific destination; avoid multiple identical Learn More labels without accessible context. Disabled purchase buttons are not a substitute for explaining unavailability.

Minimum target design 44×44px. Focus uses an outline, not just a subtle shadow. Buttons require visible default, hover, pressed and focus states. A selected informational duration control uses aria-pressed plus associated status text. No new permission or subscription state is represented.

Mobile navigation remains an accessible disclosure, not a simulated application sidebar. Preserve existing current-role workspace links, Student registration meaning, ThemeButton, Escape handling and focus return. Dropdowns need a separate meaningful approved destination map; no hover-only menus.

## Interaction system

Use 120–180ms transitions for border/background/shadow. Avoid moving text blocks or scaling entire readable previews. Optional section reveal must begin with content visible without JS/animation and honor reduced motion; default recommendation is no scroll reveal until browser assurance exists. No autoplay, parallax, carousel dependency or focus-triggered layout movement.

Native FAQ/disclosure behavior is preferable to a new accordion package. Essential planned-status text stays outside collapsed content. Noninteractive cards should not look clickable; interactive areas must resolve to real existing destinations.

## Compatibility and evidence

Keep selectors within the marketing shell and separate marketing main changes from account-specific rules. New token changes can affect account presentation even when auth logic is unchanged, so include that in later verification. No current card, hover, responsive or accessibility behavior was tested here. See [responsive specification](RESPONSIVE_VISUAL_SPECIFICATION.md).


No implementation, asset generation, installation, browser, build, test or provider execution occurred. H1/H2 remain OPEN. P1-C remains stopped.
