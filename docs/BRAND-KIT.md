# Amlak brand kit (v9, December 2026)

This is the written rule set behind the living brand page at `/brand/`. The tokens themselves live in `src/styles.css`; the page reads them, so what it shows is what ships in the app, the console and the site.

## 1. Direction

Amlak's own colours are a strong green and a saturated gold. On a phone screen, used at full strength over large areas, they read as heavy. Version 9 keeps both hues and sets the product in lighter shades of them: a warm off-white canvas with a faint gold and green glow, white surfaces, deep green text, and the full-strength colours kept for actions, money and highlights. The result is bright and calm, and still recognisably Amlak.

Light appearance is the default for new and existing users (persisted store version 7 resets the theme to light once). Dark appearance remains available in Account.

## 2. Logo

| Rule | Detail |
|---|---|
| Form | The full Amlak tile: gold field, white arch, green band, wordmark, white keyline. Never recoloured, outlined, rotated or taken apart. |
| Clear space | A quarter of the tile's width on every side. |
| Minimum size | 24 px on screen. |
| On photos | Only over a deep green scrim. |
| Credit | "Built by DAO Proptech Consultants" with the DAO Proptech logo, at least 24 px tall, in every footer (site, console rail, app Account screen, brand page). Amlak comes first, the credit sits after a hairline. |
| Master files | The tile in the code is a working reconstruction. Ask Amlak for the master files before any print or external use. |

## 3. Colour

Two brand scales of 12 steps, on sage neutrals. Steps keep their meaning across scales (Radix model).

| Step | Use |
|---|---|
| 1 to 2 | Backgrounds and subtle fills |
| 3 to 5 | Component fills: rest, hover, pressed |
| 6 to 8 | Dividers, borders, strong borders and focus |
| 9 | Solid brand fill |
| 10 | Hover on the solid fill |
| 11 to 12 | Text |

Green: `--green-1` #f3f9f5 to `--green-12` #062d1b; step 9 is Amlak Green #0c653a.
Gold: `--gold-1` #fefcf0 to `--gold-12` #2e2602; step 6 is the logo gold #dfc42b, step 7 #c7a90f is the darker gold for fills that need contrast.
Sage neutrals: `--gray-1` #fbfcfb to `--gray-12` #04140d.

Semantic: success #0f8a5c, warning #a8670c, danger #cc3333, info #1f6f8b, each with a soft tint for backgrounds.

Pairing rules:
- Text on gold is always deep green (#062d1b or #1d1700), never white.
- Text on Amlak Green is white; a highlight on green is gold.
- Blue and purple are not brand colours. Info blue is used only for neutral status. Icon tiles that need variety use the brand family: Amlak Green #0c653a, logo green #005a50, green 7 #3f8d63, teal #1b8f7f, gold, and amber #a8670c for warnings.

### Gradients

| Name | Token | Use |
|---|---|---|
| Dawn | `--grad-dawn` | Hero cards and the welcome |
| Deep | `--grad-deep` | Money card, headers, membership card, brand page header |
| Gold light | `--grad-gold` | "Your shares" highlights |
| Canvas | `--grad-canvas` over `--background` | App background (`.app-canvas`) |

## 4. Surfaces, shape and depth

- Canvas #f5f7f3, surface #ffffff, surface 2 #f9fbf8, surface 3 #eef3ee.
- Depth comes from surface tiers first, then three green-tinted shadows: `--shadow-1` (cards), `--shadow-2` (raised, popovers), `--shadow-3` (sheets, dialogs).
- Radius: controls 12 px, cards 18 px, sheets 24 px, phone frame 44 px, pills full. Nested corners stay concentric.

## 5. Type

- The Apple system font (SF Pro) on Apple devices and Inter elsewhere, so the app feels native on iPhone. Noto Kufi Arabic for Arabic. DM Mono only for references and hashes.
- Scale used in the app: Display 44/48 bold, Title 29/32 bold, Heading 20/26 bold, Body large 17/26, Body 15/22, Label 13/18 semibold. Headings track in (-0.02em to -0.035em).
- Every figure that aligns or animates uses tabular numerals.

## 6. Icons

Lucide line icons on a 24 px grid: 2 px stroke in controls, 1.75 at feature size, `currentColor`. Icons sit in soft tiles whose colour carries meaning: brand (home, property), gold (money, shares), info (identity), success, warning, danger. No emoji as icons.

## 7. Components

- One primary action per screen; the button says what happens ("Sell for AED 4,131.07", "Publish").
- Button variants: primary (green), secondary (green tint), outline, ghost, gold (Property Share actions), dark, danger.
- Every control has rest, hover, pressed, focus, disabled and loading states. Focus ring is 2 px in `--ring`.
- Amlak AI is marked by a sparkle and the AI gradient orb. Every suggestion shows its reasons and a confidence level, and never acts by itself.

## 8. 3D visuals

The welcome and the Property Share explainer use three drawn 3D scenes (`src/app/three-d.tsx`): a tower of 100 isometric blocks with the person's shares in gold, a tilted phone with floating proof cards, and a fanned stack of title deed, register and custody. They are SVG and CSS 3D, so they stay sharp at any size, cost no 3D library, and render as still frames under reduced motion. Generated renders were not used, so no credits were spent.

## 9. Motion

Material 3 easing: standard `cubic-bezier(0.2, 0, 0, 1)`, enter `cubic-bezier(0.05, 0.7, 0.1, 1)`, leave `cubic-bezier(0.3, 0, 0.8, 0.15)`. Press 150 ms, enter 250 ms, sheets and panels 400 ms or a 380/38 spring, leave 200 ms. Animate transform and opacity only. Nothing waits on an animation.

## 10. Voice

- Complete sentences in plain English and Arabic.
- Risks sit next to the action: values can go down as well as up.
- Scenarios are Conservative, Base and Target.
- Home finance appears only as "later, through partner banks".
- Property Share never implies residency or the golden visa.
- No dashes as punctuation, no hype words, no trading language for resale (no order book, bids or asks), no legal opinions, no unchecked figures.
