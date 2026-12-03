# EduNex — Proposed Color System

Date: 24 November 2026 (Asia/Karachi).  
Project: `C:/Users/ALAM PC/OneDrive/Documents/LMSs/my-lms`.  
Status: **DESIGN PROPOSAL ONLY — IMPLEMENTATION NOT AUTHORIZED**. Existing P3 remains protected.

## Existing implementation to preserve now

Current scoped light tokens: background #FAFBFE, surface #FFFFFF, soft #F0F3FA, ink #14213B, muted #56647A, border #DDE3EF, accent #5146D8, primary #4F46E5, focus #6654E8. Current dark background #111625, surface #192033, soft #20293E, ink #F0F2FC, muted #ADB8CE, border #344059, accent #B4ADFF, primary #AAA1FF, button ink #15112E and focus #B4ADFF.

The existing AppContext reads edunex-theme and sets documentElement.dataset.theme and colorScheme. Preserve that mechanism, its default and its storage behavior. No theme or token is changed by this package.

## Proposed coordinated palette

These candidates extend the same semantic vocabulary; do not create a parallel global theme. Contrast has not been measured in this task. Every final foreground/background/state pairing needs later authorized verification.

| Semantic role / existing token | Proposed light | Proposed dark | Intended use |
| --- | --- | --- | --- |
| Canvas / --sm-bg | #F8FAFC | #111625 | Main page canvas |
| Surface / --sm-surface | #FFFFFF | #192033 | Cards and product frames |
| Quiet surface / --sm-soft | #EEF2F8 | #20293E | Editorial alternate sections |
| Text / --sm-ink | #111827 | #F0F2FC | Headings and important copy |
| Secondary / --sm-muted | #475569 | #B5C0D5 | Body supporting text |
| Border / --sm-line | #D6DEEB | #43516C | Dividers and surfaces |
| Primary fill / --sm-primary | #4F46E5 | #B4ADFF | Primary button |
| Primary text / --sm-button-ink | #FFFFFF | #15112E | Button foreground |
| Link / --sm-accent | #4338CA | #C4BEFF | Inline links and selected state |
| Focus / --sm-focus | #4338CA | #C4BEFF | Focus outline |
| Decorative violet | #7C3AED | #A78BFA | Small illustration accents only |
| Decorative cyan | #0891B2 | #67E8F9 | Small diagram connectors; not body copy |

Use navy/slate for most surfaces. Indigo owns action hierarchy. Violet/cyan appear only inside a coherent illustration family or brief emphasis. Never use a full saturated gradient as the default section background.

## States and semantic labels

| State | Light candidate pair | Dark candidate pair | Required non-color cue |
| --- | --- | --- | --- |
| Existing LMS | #166534 on #ECFDF3 | #A7E3C1 on #17372B | Text: Existing LMS |
| Planned | #854D0E on #FFFBEB | #F5D68D on #3C321F | Text: Planned—not activated |
| Error | #991B1B on #FEF2F2 | #FECACA on #451D26 | Error text plus appropriate icon |
| Information | #1E40AF on #EFF6FF | #BFDBFE on #1B3155 | Concise explanatory text |

Component errors must reflect actual failures, never pretend a contact form exists. Existing-capability labels do not certify runtime availability.

Buttons: default indigo; hover a modest shade shift (light candidate #4338CA); pressed candidate #3730A3. Dark hover candidate #C4BEFF with retained dark foreground. Selected billing-duration state needs border plus pressed semantics, not color alone. Do not add disabled purchase controls; purchase is unavailable and should be stated in text.

Use a 3px visible focus outline with 3–5px offset, checking it against both adjacent surfaces. Non-interactive card borders can be quiet; control outlines and states need explicit contrast assessment. Text on photographs requires an opaque backing, not optimistic contrast assumptions.

## Approval and validation

Approve final palette, evaluate normal/large text, icons, controls, badges, selected and focus states in both actual themes. Do not claim WCAG compliance from hexadecimal values alone. Token implementation would be confined to the existing approved marketing stylesheet after separate authorization; account screens share this shell, so their appearance needs compatibility review.


H1/H2 remain OPEN. P1-C remains stopped. No application, asset generation, browser, build, test, provider integration or deployment is authorized by this document.
