---
'@artisanpack-ui/tokens': minor
'@artisanpack-ui/css': minor
'@artisanpack-ui/manifest': minor
---

Navigation sizes are tokens (#147, D-088). `--apui-nav-item-height` follows density (28px compact, 36px default, 44px comfortable, the touch size for top-level items) and `--apui-nav-group-height` sizes sub-menu items (28px, 28px, 40px). Menu reads both. `--apui-sidebar-width-collapsed` (64px) is now a real token, which AppShell and ReportShell read without a fallback.
