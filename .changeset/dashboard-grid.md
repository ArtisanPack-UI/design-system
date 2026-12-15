---
'@artisanpack-ui/behavior': minor
'@artisanpack-ui/css': minor
'@artisanpack-ui/manifest': minor
'@artisanpack-ui/testing': minor
---

Add DashboardGrid and DashboardWidget, a dashboard people arrange themselves (#153, D-063).

- One layout is stored for the widest grid (`{ id, x, y, w, h, size }`); narrower grids, picked by the grid's own width, show the widgets in reading order, and a move there is packed back into the wide layout. Collisions only push widgets down.
- Widgets snap to named sizes (default S 3×2, M 4×4, L 6×4, XL 12×4), each widget listing the ones it supports, and a size chip shows the current one in edit mode.
- Mouse, touch (long-press, edge auto-scroll) and keyboard (Space or Enter, the arrows, Shift and the arrows, Escape, Delete) all move and resize, with a snapping preview and every step announced through the shared live region. Reduced motion drops the lift and the gliding pushes.
- behavior: the layout rules (`dashboardProject`, `dashboardPackBack`, `dashboardPlace`, …), the `createDashboardGrid` controller, `apuiDashboardGrid` for Alpine and Livewire, and `useDashboardGrid` for React and Vue.
- css: `.apui-dashboard-grid` and `.apui-dashboard-widget`, sized by `--apui-dashboard-columns`, `--apui-dashboard-row` and `--apui-dashboard-gap`.
- manifest and testing: both manifests with examples, the generated PHP and fixtures.
