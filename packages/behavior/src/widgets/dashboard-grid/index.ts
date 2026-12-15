/**
 * DashboardGrid (#153, D-063): a grid of widgets the user moves and resizes,
 * with the layout stored for the widest grid. `./layout` holds the rules
 * (projection, pack-back, collisions); `./controller` the pointer, touch and
 * keyboard editing every stack shares. The Alpine component is
 * `apuiDashboardGrid`; React and Vue have `useDashboardGrid`.
 */
export * from './layout';
export * from './controller';
