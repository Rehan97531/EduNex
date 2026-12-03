# EduNex — UI/UX, Design System and Motion

Prepared: 25 November 2026 (Asia/Karachi).  
Status: Documentation only; source-inspected, not production certification.  
Project: C:/Users/ALAM PC/OneDrive/Documents/LMSs/my-lms.

## Identity and scope

Retain Learning in Focus: navy foundation, blue actions, teal learning signals, readable typography and task-led storytelling. Six public marketing pages are implemented. Dashboard refinements are future separately approved work.

Current palette: navy #142B4A; primary #2457D6; canvas #F5F8FC; surface #FFFFFF; ink #172033; body #475569; teal #17A89B; learning text #08766D on #E7F7F5; quiet surface #EAF1FF. Optional AI indigo is not implicitly approved.

Dark: canvas #101C2C; surface #17283D; raised #1B3350; ink #EDF3FC; secondary #B4C4D9; action #9BBDFF with #10243B label; teal #62D8CD. Preserve the existing data-theme mechanism.

## Current page design

| Page | Current composition and boundaries |
|---|---|
| Homepage | Navy editorial hero, labeled fictional curriculum, learning/creator perspectives, capabilities, AI/human-review stories, future direction, FAQ, CTA |
| Features | Existing/planned filter; category sections and labeled conceptual AI/course visuals |
| Solutions | Audience-specific illustrations, real-current-foundation descriptions and future limitations |
| Pricing | Starter/Professional/Enterprise proposed cards; explanatory Monthly/Yearly selection; no purchase |
| About | Mission, learning philosophy, conceptual illustration and current/future separation |
| Contact | Explicit unpublished channel; only existing information/catalog/login links |

Preserve headline exactly: “Launch, Manage & Grow Your Online Learning Business with EduNex.”
Preserve Explore the LMS → /learning-hub. Existing /register creates a Student account. Never imply independent academy activation or Start Free SaaS terms.

## Tokens and typography

Source: ../../src/styles/saas-marketing.css. Existing stacks use Manrope/Inter/Aptos/Segoe UI/system fallbacks; actual rendered availability is unverified. Do not download fonts.

Design targets: hero 48–52px desktop, 34–38px mobile; page 34–40px; section 28–32px; card 18–20px; body 16px; UI 15–16px; caption 14px. Current responsive overrides vary within the approved direction.

Spacing: 4/8/12/16/24/32/48/64/80/96px; max content 1240px; cards 16px radius; controls 8–12px; desktop padding 24–32px; mobile 20–24px. Never impose fixed text heights.

## Components and states

Use existing Lucide icons. Buttons/filters/pricing controls need default, hover, pressed, focus and meaningful disabled/loading states. Static illustrations/cards must not pretend to perform backend actions. Native details/summary retain disclosure semantics. Concept art is visibly labeled, not a product screenshot.

Essential control borders use marketing-scoped candidates #7C8DA5 light / #6986A6 dark. Decorative dividers remain quieter. No color-only state communication.

## Motion implementation and limitations

Existing CSS provides short link/button/filter feedback, hero-art entrance, menu/disclosure transitions and reduced-motion overrides. Marketing layout uses IntersectionObserver + Web Animations for eligible figures, with visible default content and cleanup. Account paths are excluded; no external motion library or animation provider is added.

Content is never hidden awaiting reveal. Current heading/CTA are immediately available. No autoplay/parallax/continuous floating or route transition dependency. Some figures remounted by filters may not receive one-time entrance until navigation; animation is optional decoration, not feature behavior.

## Contrast and accessibility

Previously calculated solid pairs: white/blue 6.16:1; body/canvas 7.11:1; white/teal only 2.95:1; learning text/pale teal 4.98:1; caption #64748B on #EAF1FF only 4.20:1. These calculations are not rendered accessibility certification. Avoid white normal text on teal; assess captions on actual surfaces.

Target WCAG 2.2 AA: keyboard order, labels/landmarks, visible focus, meaningful link names, reduced motion, non-color state, text/control contrast, actual zoom and reflow. Do not replace real browser zoom with CSS transforms/device scale factor.

## Responsive matrix

Required widths: 320/360/375/390/768/1024/1280/1440/1920px. Single-column mobile hero/pricing; responsive audience panels; controlled desktop width; touch-friendly actions with 44px comfort goal; no global overflow hiding.

## Verification status

Source and generated build artifacts were checked in earlier authorized work. Latest earlier production build succeeded with a large-chunk warning. Browser, screen-reader, zoom, animation performance and responsive acceptance remain unverified/blocked pending approved isolation. No new build/test/browser ran for this handbook.

Prior detailed specifications remain in [premium visual review](../premium-visual-review/PREMIUM_VISUAL_DIRECTION.md). Some retained registers have historical pending fields; only explicit recorded Owner instructions establish later authorization.
