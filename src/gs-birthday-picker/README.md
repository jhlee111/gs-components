# `<gs-birthday-picker>`

Touch-optimized birthday date input. Three-step picker: pick a decade, a year, a month, and a day. Decades live on a horizontal scroll-snap rail with buttons that name the decade they lead to; months expand into a 3×4 grid; days render as a month calendar.

```html
<gs-birthday-picker show-age></gs-birthday-picker>

<script type="module">
  const el = document.querySelector('gs-birthday-picker');
  el.addEventListener('gs-birthday-selected', (e) => {
    console.log(e.detail); // { year, month, day, date, iso, age }
  });
</script>
```

---

## Install

```bash
npm install gs-webcomponents lit
```

Import the component once in your app entry:

```js
import 'gs-webcomponents/gs-birthday-picker';
```

After import, `<gs-birthday-picker>` is registered globally and can be used anywhere in your HTML.

---

## Sizing

The component **cannot be content-sized**: `container-type: size` applies size containment in both axes, so a host with no height resolves to zero and every panel spills out of the card. `:host` therefore ships a default `height: 36rem` — the measured floor of the tallest step (portrait year grid: five rows at a 48px row minimum, plus the decade rail, the dots and the result bar's 5rem reserve). A `height`, `max-height` or flex basis set on the element from the outer tree overrides a `:host` rule, so any consumer that sizes the box wins.

Internally the component uses `container-type: size`, so shadow DOM layout adapts to the _host's actual box_, not the outer viewport — the compact landscape-phone layout activates whenever the host is ≤480px tall and ≥700px wide, regardless of where the component is embedded.

Recommended patterns:

```html
<!-- Full-page signing flow (Tailwind) -->
<div class="h-[calc(100svh-14rem)] min-h-[36rem]">
  <gs-birthday-picker></gs-birthday-picker>
</div>

<!-- Modal / fixed card -->
<div style="height: 520px;">
  <gs-birthday-picker></gs-birthday-picker>
</div>

<!-- Inline, uses the 36rem default -->
<gs-birthday-picker></gs-birthday-picker>
```

Give it less than 36rem and nothing is lost: each panel scrolls its own grid rather than clipping, so every year, month and day stays reachable in a short box. Panels reserve 5rem of bottom padding for the absolutely-positioned result bar, so selecting a date does not cause layout shift.

Container-query breakpoints (evaluated on the host's own box, not the viewport):

| Host size | Layout |
| --- | --- |
| Default (tall / portrait) | Year step stacked vertically; 5-col year grid (2-col in portrait viewports). |
| `max-height: 480px and min-width: 700px` (e.g. landscape phone) | Year step reshapes into 2-col: decade nav + dots on the left, year grid on the right. Month grid compresses to 4×3. |

## Decade navigation

The decades are a horizontal **scroll-snap rail**: one page per decade, snapped to its leading edge. Dragging tracks the finger and keeps its momentum, and a trackpad or wheel drives it too. The label, the dots and the step buttons all read their state back off the rail, so they cannot name a decade the rail is not showing.

The two step buttons flanking the label name the decade they lead to (`‹ 1980s` / `2000s ›`) rather than pointing with a bare chevron. At either end the unavailable button keeps its box and goes invisible, so the current decade never shifts sideways. Buttons and dots scroll the rail (smoothly, unless `prefers-reduced-motion: reduce`).

---

## Attributes / properties

| Attribute | Property | Type | Default | Notes |
| --- | --- | --- | --- | --- |
| `show-age` | `showAge` | boolean | `true` | Show computed age in the result bar. |
| `min-year` | `minYear` | number | `1930` | Earliest selectable year. |
| `max-year` | `maxYear` | number | current year | Latest selectable year; future years are disabled. |
| `default-decade` | `defaultDecade` | number | current year − 30, floored to decade | Decade shown on first open. |
| `value` | `value` | string | `''` | ISO `YYYY-MM-DD` of the complete date, `''` while the date is incomplete; reflected to attribute. Setting it at any time moves the picker: a valid date jumps to the month/day step showing that day, `''` returns to the year step, anything else is ignored. Setting it fires no event. |

---

## Events

| Event | Detail |
| --- | --- |
| `gs-birthday-changed` | `{ year, month, day }` — fired on any selection change (partial or complete). |
| `gs-birthday-selected` | `{ year, month, day, date, iso, age }` — fired once all three fields are set. |

Both events bubble and cross shadow DOM boundaries.

## Methods

| Method | Effect |
| --- | --- |
| `reset()` | Clears the selection (`value = ''`) and returns to the year step, even when only a year or month had been picked. Fires no event. |

Under Phoenix LiveView the element sits inside `phx-update="ignore"`, so a server re-render never reaches `value`: set the property (or call `reset()`) from the hook instead.

---

## Styling

The component participates in the shared `gs-components` theme system. Override the `--gs-*` tokens on (or inside) the element to re-skin:

```css
gs-birthday-picker {
  --gs-bg: #ffffff;
  --gs-fg: #1a1714;
  --gs-muted: #a09a90;
  --gs-accent: #d35322;
  --gs-accent-soft: #fef0e8;
  --gs-border: #e5e1da;
  --gs-radius: 16px;
  --gs-touch-min: 56px;
  --gs-font-family: 'DM Sans', sans-serif;
  --gs-font-mono: 'DM Mono', monospace;
  --gs-font-serif: 'Instrument Serif', serif;
}
```

All tokens have sensible fallbacks (see `src/shared/theme.js`), so you only need to set what you want to change.

---

## Phoenix LiveView

See the main [README.md](../../README.md#phoenix-liveview) for the generic LiveView integration pattern (hook wiring, colocated hooks, `phx-update="ignore"` rationale). The component dispatches `gs-birthday-selected` and `gs-birthday-changed`; map those to LiveView events via the hook.
