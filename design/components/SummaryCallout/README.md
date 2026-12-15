# SummaryCallout

One sentence that answers the page's question before any chart: how the site is doing, what changed. Written by AI and labelled as such, or picked by a rule from fixed, translatable sentences. The figures it turns on are marked, and Explain lists every figure behind it.

## Anatomy

Root `.apui-summary-callout`. Parts, scoped by `data-scope="summary-callout"`: body (aiLabel, then text or, while writing, placeholder), meta (explainTrigger, caption, status) and explain (the popover). The AI label is a Badge (`.apui-badge`, soft, secondary, sm) with a sparkles icon; Explain is a Button (ghost, primary, xs) with an info icon; the panel is a Popover (`.apui-popover`, Popover's parts and scope).

```
[✦ AI] Sessions are up ▐10%▌ on the previous 28 days, mostly from ▐organic search▌.
       Google brought about 1,430 more sessions…
ⓘ Explain   Written by AI from this report's totals. No visitor-level data is sent.
```

## Props

| Prop | Values | Default |
|---|---|---|
| `variant` | ai · plain | plain |
| `state` | ready · writing | ready |
| `caption` | text | — |
| `explain` | content (shows the Explain button) | — |
| `open` | boolean | false |
| `aiLabel` / `aiDescription` | strings | AI / Written by AI |
| `explainLabel` / `explainTitle` | strings | Explain / How this summary was written |
| `writingLabel` | string | Writing summary… |

## Look

- The sentence is body-lg (16/24) in default text. It's one sentence, two at most; the callout isn't a paragraph.
- Figures and names it turns on are `<mark>`s: semibold, `--apui-color-primary-soft-foreground` on `--apui-color-primary-soft`, a 3px inline padding and a small radius. Weight carries the emphasis, so it's never colour alone; in forced colors a mark is Mark on MarkText.
- The AI label sits on the sentence's first line at the inline start; it mirrors in RTL.
- The meta row is muted body-sm: the Explain button (its ghost padding pulled back so its text lines up with the sentence), then the caption.
- The callout has no surface of its own: put it in a Card or a WidgetFrame's body.

## Variants and states

| | Look |
|---|---|
| ai, ready | AI label, the sentence, Explain and "Written by AI from this report's totals…" |
| ai, writing (`aria-busy`) | AI label, two Skeleton text lines (92% and 64%) in place of the sentence, and an xs spinner with "Writing summary…" |
| plain | The sentence and "Summary from the numbers below"; no label |
| plain, as fallback | When the AI fails, times out (3 s) or its numbers don't match the report: the plain sentence, with "Summary from the numbers below · the AI summary is unavailable right now" |

AI text and the plain sentence are never shown together, and AI text never appears without its label.

## Explain

The panel, titled "How this summary was written", lists each figure the sentence uses ("Sessions: 24,615 against 22,418 in the previous 28 days (+9.8%)."), then a muted note on where the numbers came from and when the text was written, then the actions: Copy summary (Clipboard) and Use the plain summary (a ghost Button). It's at most 380px wide.

## Accessibility

- The AI label is text ("AI") followed by hidden `aiDescription` ("Written by AI"), never an icon alone.
- While writing the root is `aria-busy`; the skeleton is hidden and the status is visible text, not a live region. The callout never announces itself: the page's Announcer reads the new sentence once.
- The Explain button has `aria-haspopup="dialog"`, `aria-expanded` and `aria-controls`; the popover is a non-modal dialog named by `explainTitle`. Focus moves into it when it opens and back to the button on Escape.
- Sentences are whole translatable strings with placeholders, so translators can reorder them; never build one from fragments.
- Text keeps 4.5:1 in every theme: the sentence on the surface, a mark's foreground on its tint, the caption.

## Do

- Lead the page with it, above the KPIs, when the page answers one question.
- List every figure behind the sentence in Explain.
- Fall back to the plain variant quickly, rather than leave it writing.

## Don’t

- Don't render AI output as HTML. Report data reaches the prompt, so the model can echo markup: have it return text segments, escape each and add the `<mark>`s yourself.
- Don't mark more than two or three figures; emphasis everywhere is emphasis nowhere.
- Don't mix AI and rule-based text, or show AI text without the label.
- Don't put actions other than Explain in the callout.
