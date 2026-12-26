---
"@artisanpack-ui/behavior": patch
---

Markdown rendering no longer takes quadratic time on long runs of spaces or newlines (for example 100,000 spaces before a line break, which took tens of seconds). The output is unchanged.
