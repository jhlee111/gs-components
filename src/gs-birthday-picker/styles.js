import { css } from 'lit';

export const styles = css`
  /* ============================================================
     BOX MODEL / SIZING PHILOSOPHY
     ------------------------------------------------------------
     The component is intentionally box-agnostic:

       - :host sets display:block with NO height/max-height.
       - The consumer chooses the outer size by wrapping the element
         (e.g. a div with height: 520px, or min-height / 100svh-based).
       - When a height is given, .container fills it (height: 100%)
         and internal panels flex-fill to consume the available space.
       - When no height is given, the component sizes to its natural
         content (acceptable for long, scrollable host pages).

     We also opt-in to container queries via container-type: size so
     the shadow DOM can adapt to the HOST'S actual box, not the
     viewport. This is what allows the compact 2-column year step to
     kick in on short+wide hosts (e.g. landscape phones) even when
     the host page itself is a totally different size.
     ============================================================ */
  :host,
  :host * {
    /* iOS Safari: host-page touch-action does not propagate through
       Shadow DOM, and per-element values (default: auto) win for taps
       that hit the descendant — so :host alone is NOT enough.
       Apply to every shadow descendant so double-tap-to-zoom is
       disabled regardless of where the tap lands. */
    touch-action: manipulation;
  }

  :host {
    display: block;
    font-family: var(--_font);
    user-select: none;
    -webkit-user-select: none;
    -webkit-tap-highlight-color: transparent;
    container-type: size;
    container-name: picker;
    /* size containment means the host CANNOT be content-sized: with no height
       it resolves to 0 and every panel spills out of .container's clip. This
       default is what an unstyled <gs-birthday-picker> renders at. A height,
       max-height or flex basis set on the element from the outer tree wins
       over a :host rule, so consumers that size the box are untouched. The
       value is the measured floor of the tallest step (portrait year grid:
       5 rows at a 48px row minimum, plus the nav, the dots and the result
       bar's 5rem reserve) — one notch under it and the default box would
       ship with a scrollbar. */
    height: 36rem;
  }

  .container {
    position: relative;
    background: var(--_bg);
    border-radius: 20px;
    overflow: hidden;
    box-shadow: 0 2px 6px rgba(0,0,0,0.06), 0 12px 40px rgba(0,0,0,0.06);
    display: flex;
    flex-direction: column;
    /* When the host has a definite height, fill it. When the host is
       content-sized, height: 100% resolves to auto and the container
       sizes to its children instead. */
    height: 100%;
  }

  /* ===== HEADER ===== */
  .header {
    flex: 0 0 auto;
    padding: 20px 28px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    border-bottom: 1px solid var(--_border);
  }
  .header-label {
    font-size: clamp(14px, 1.8vw, 20px);
    font-weight: 500;
    color: var(--_muted);
    text-transform: uppercase;
    letter-spacing: 0.06em;
  }
  .header-value {
    font-size: clamp(16px, 2vw, 22px);
    font-weight: 600;
    color: var(--_fg);
    font-family: var(--_font-mono);
  }
  .header-back {
    background: none;
    border: 1px solid var(--_border);
    border-radius: 12px;
    padding: 12px 20px;
    font-size: clamp(15px, 1.8vw, 20px);
    color: var(--_fg);
    cursor: pointer;
    font-family: inherit;
    transition: background 0.15s;
    min-height: var(--_touch-min);
    display: flex;
    align-items: center;
  }
  .header-back:active {
    background: var(--_border);
  }
  .header-month {
    background: var(--_accent);
    border: none;
    border-radius: 12px;
    padding: 10px 20px;
    font-size: clamp(15px, 1.8vw, 20px);
    color: white;
    cursor: pointer;
    font-family: inherit;
    font-weight: 600;
    min-height: var(--_touch-min);
    display: flex;
    align-items: center;
    gap: 8px;
    transition: all 0.15s;
  }
  .header-month:active {
    transform: scale(0.97);
    opacity: 0.85;
  }
  .header-month-arrow {
    font-size: clamp(12px, 1.4vw, 16px);
    opacity: 0.7;
  }

  /* ===== YEAR STEP ===== */
  .year-step {
    flex: 1 1 auto;
    min-height: 0;
    overflow: hidden;
    /* 5rem bottom padding reserves space for the absolute result-bar
       so selected-state content isn't hidden beneath it. */
    padding: 0 0 5rem;
    display: flex;
    flex-direction: column;
  }

  .decade-nav {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 20px 16px 10px;
  }
  .decade-label {
    font-family: var(--_font-serif);
    font-size: clamp(28px, 4vw, 48px);
    color: var(--_fg);
    font-weight: 400;
    flex: 1 1 auto;
    min-width: 0;
    text-align: center;
  }
  /* The step buttons name the decade they lead to, so the axis is legible
     from the control itself rather than from an arrow plus a caption. At a
     boundary the button keeps its box and goes invisible: hiding rather
     than removing stops the current-decade label from jumping sideways when
     the signer reaches either end. */
  .decade-step {
    display: flex;
    align-items: center;
    gap: 6px;
    flex: 0 0 auto;
    min-height: var(--_touch-min);
    padding: 8px 14px;
    border-radius: 999px;
    border: 1px solid var(--_border);
    background: var(--_bg);
    font-family: var(--_font-mono);
    font-size: clamp(15px, 1.8vw, 20px);
    color: var(--_muted);
    cursor: pointer;
    white-space: nowrap;
    transition: all 0.15s;
  }
  .decade-step:active {
    background: var(--_accent-soft);
    border-color: var(--_accent);
    color: var(--_fg);
    transform: scale(0.96);
  }
  .decade-step[disabled] {
    visibility: hidden;
    pointer-events: none;
  }
  .decade-step-arrow {
    font-size: 1.2em;
    line-height: 1;
    opacity: 0.55;
  }

  /* The decade rail is a native scroll-snap carousel: the page tracks the
     finger, keeps its momentum and rubber-bands at both ends, and a trackpad
     or wheel drives it for free. The previous version measured the drag in JS
     and never drew it — the decade simply changed under you. */
  .decade-swipe-area {
    position: relative;
    display: flex;
    overflow-x: auto;
    overflow-y: hidden;
    scroll-snap-type: x mandatory;
    overscroll-behavior-x: contain;
    -webkit-overflow-scrolling: touch;
    scrollbar-width: none;
    /* Horizontal padding belongs to the page, not the scroller: a flex
       scroller's trailing padding is dropped by several engines, which would
       crop the last decade. */
    padding: 12px 0 24px;
    flex: 1 1 auto;
    min-height: 0;
  }
  .decade-swipe-area::-webkit-scrollbar {
    display: none;
  }

  .decade-page {
    display: grid;
    grid-template-columns: repeat(5, minmax(0, 1fr));
    grid-auto-rows: 1fr;
    gap: clamp(8px, 1.2vw, 16px);
    /* One rail-width per decade, snapped to its leading edge. 100% resolves
       against the scroller's content box, so the pages track the host. */
    flex: 0 0 100%;
    box-sizing: border-box;
    padding: 0 24px;
    scroll-snap-align: start;
    scroll-snap-stop: always;
    min-height: 0;
    /* A host too short for five rows scrolls the years rather than clipping
       1998/1999 behind the rail's overflow. */
    overflow-y: auto;
  }

  .year-btn {
    padding: 8px;
    min-width: 0;
    overflow: hidden;
    border-radius: var(--_radius);
    border: 1px solid var(--_border);
    background: var(--_bg);
    font-family: var(--_font-mono);
    font-size: clamp(18px, 2.5vw, 28px);
    color: var(--_fg);
    cursor: pointer;
    transition: all 0.12s;
    text-align: center;
    min-height: 48px;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .year-btn:active {
    transform: scale(0.95);
    background: var(--_accent-soft);
    border-color: var(--_accent);
  }
  .year-btn.future {
    opacity: 0.2;
    pointer-events: none;
  }

  .swipe-dots {
    display: flex;
    justify-content: center;
    gap: 8px;
    padding: 8px 0 16px;
  }
  .swipe-dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: var(--_border);
    transition: all 0.2s;
    cursor: pointer;
  }
  .swipe-dot.active {
    background: var(--_accent);
    width: 24px;
    border-radius: 4px;
  }

  /* ===== MONTH+DAY STEP ===== */
  .monthday-step {
    display: flex;
    overflow: hidden;
    padding-bottom: 5rem;
    flex: 1 1 auto;
    min-height: 0;
  }

  .month-expanded {
    flex: 1 1 100%;
    overflow-y: auto;
    padding: clamp(16px, 3vw, 32px);
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    grid-template-rows: repeat(4, 1fr);
    gap: clamp(10px, 1.5vw, 18px);
    max-width: 36rem;
    margin: 0 auto;
    min-height: 0;
  }

  .month-grid-btn {
    border-radius: var(--_radius);
    min-width: 0;
    overflow: hidden;
    border: 2px solid var(--_border);
    background: var(--_bg);
    font-family: inherit;
    font-size: clamp(16px, 2.4vw, 24px);
    font-weight: 500;
    color: var(--_fg);
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: 56px;
    transition: all 0.15s;
  }
  .month-grid-btn:active {
    transform: scale(0.95);
    background: var(--_accent-soft);
    border-color: var(--_accent);
  }
  .month-grid-btn.selected {
    background: var(--_accent);
    border-color: var(--_accent);
    color: white;
    font-weight: 600;
  }

  /* ===== DAY PANEL ===== */
  .day-panel {
    flex: 1 1 auto;
    padding: clamp(12px, 2vw, 28px);
    display: flex;
    flex-direction: column;
    align-items: center;
    min-height: 0;
  }

  .day-header {
    display: grid;
    grid-template-columns: repeat(7, minmax(0, 1fr));
    gap: 4px;
    margin-bottom: 8px;
    width: 100%;
    max-width: 32rem;
    flex: 0 0 auto;
  }
  .day-header span {
    text-align: center;
    font-size: clamp(12px, 1.5vw, 17px);
    font-weight: 600;
    color: var(--_muted);
    padding: 6px 0;
  }

  .day-grid {
    display: grid;
    overflow-y: auto;
    grid-template-columns: repeat(7, minmax(0, 1fr));
    grid-template-rows: repeat(6, 1fr);
    gap: clamp(4px, 0.6vw, 8px);
    width: 100%;
    max-width: 32rem;
    flex: 1 1 auto;
    min-height: 0;
  }

  .day-cell {
    border-radius: 50%;
    min-width: 0;
    overflow: hidden;
    border: none;
    background: transparent;
    font-family: var(--_font-mono);
    font-size: clamp(15px, 2vw, 22px);
    color: var(--_fg);
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: all 0.1s;
    min-height: 40px;
  }
  .day-cell:active {
    transform: scale(0.88);
  }
  .day-cell.selected {
    background: var(--_accent);
    color: white;
    font-weight: 600;
  }
  .day-cell.empty {
    pointer-events: none;
  }
  .day-cell:not(.selected):not(.empty):hover {
    background: var(--_accent-soft);
  }
  .day-cell.today:not(.selected) {
    border: 2px solid var(--_accent);
  }

  /* ===== RESULT BAR ===== */
  /* Overlays the bottom of the container as absolute so step transitions
     don't cause the host to grow in height when a date is selected. Panels
     reserve 5rem of bottom padding to avoid being hidden behind it. */
  .result-bar {
    position: absolute;
    bottom: 0;
    left: 0;
    right: 0;
    padding: 20px 28px;
    border-top: 1px solid var(--_border);
    background: var(--_bg);
    display: flex;
    align-items: center;
    justify-content: space-between;
  }
  .result-date {
    font-family: var(--_font-mono);
    font-size: clamp(16px, 2.2vw, 24px);
    color: var(--_fg);
    font-weight: 500;
  }
  .result-age {
    font-size: clamp(14px, 2vw, 22px);
    color: var(--_accent);
    font-weight: 600;
  }

  /* ===== ORIENTATION (viewport-based fallbacks) =====
     These still use viewport orientation so that portrait phones (where
     the host is typically full-width) get a 2-col year grid by default.
     Container-query rules below override these when the host box is
     short+wide regardless of viewport. */
  @media (orientation: portrait) {
    .decade-page {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
    .year-btn {
      font-size: clamp(20px, 4vw, 32px);
    }
    .month-grid-btn {
      font-size: clamp(18px, 3.5vw, 30px);
    }
  }

  @media (orientation: landscape) {
    .decade-page {
      grid-template-columns: repeat(5, minmax(0, 1fr));
    }
  }

  /* ===== COMPACT MODE (short + wide host box) =====
     Container query on the HOST's own size. Targets landscape-phone-ish
     hosts (<=480px tall, >=700px wide) regardless of what the outer
     viewport actually is. In this mode we rearrange the year step into
     a 2-column layout (decade nav + dots stacked on the left,
     year grid filling the right), and compress the month grid so its
     vertical footprint shrinks. Template shape is unchanged; this is
     pure CSS grid-column/grid-row placement. */
  @container picker (max-height: 480px) and (min-aspect-ratio: 5 / 4) {
    .year-step {
      display: grid;
      grid-template-columns: minmax(220px, 1fr) 2fr;
      grid-template-rows: auto 1fr auto;
      column-gap: 16px;
      padding: 0 16px 5rem;
    }

    .decade-nav {
      grid-column: 1;
      grid-row: 1;
      padding: 12px 4px 8px;
    }
    .decade-label {
      font-size: clamp(24px, 3vw, 36px);
    }
    /* The left column is minmax(220px, 1fr); full-size pills plus the
       serif label do not fit it, so the arrows drop and the labels shrink. */
    .decade-step {
      font-size: 13px;
      padding: 6px 10px;
      gap: 0;
    }
    .decade-step-arrow {
      display: none;
    }

    .swipe-dots {
      grid-column: 1;
      grid-row: 3;
      padding: 4px 0 8px;
    }

    .decade-swipe-area {
      grid-column: 2;
      grid-row: 1 / -1;
      padding: 8px 0;
    }
    /* 5 cols x 2 rows of year buttons for a wide, short space. */
    .decade-page {
      grid-template-columns: repeat(5, minmax(0, 1fr));
      grid-template-rows: repeat(2, 1fr);
      grid-auto-rows: unset;
      padding: 0 8px 0 0;
    }
    .year-btn {
      font-size: clamp(13px, 1.6vw, 20px);
      min-height: 40px;
      padding: 4px;
    }

    /* Compress the month grid to 4 cols x 3 rows (was 3x4) so its
       vertical footprint fits a short host without overflow. */
    .month-expanded {
      grid-template-columns: repeat(4, minmax(0, 1fr));
      grid-template-rows: repeat(3, 1fr);
      padding: clamp(8px, 1.5vw, 16px);
      gap: clamp(6px, 1vw, 12px);
      max-width: none;
    }
    .month-grid-btn {
      min-height: 40px;
      font-size: clamp(14px, 1.8vw, 20px);
    }

    /* Day panel already uses repeat(6, 1fr) rows which handles a short
       box naturally; just tighten padding and minimums. */
    .day-panel {
      padding: clamp(6px, 1vw, 12px);
    }
    .day-cell {
      min-height: 28px;
      font-size: clamp(13px, 1.6vw, 18px);
    }

    /* Shrink the header and result-bar paddings so they don't dominate
       a short host. */
    .header {
      padding: 10px 20px;
    }
    .result-bar {
      padding: 10px 20px;
    }

    .monthday-step {
      padding-bottom: 4rem;
    }
    .year-step {
      padding-bottom: 4rem;
    }
  }

  .fade-in {
    animation: fadeIn 0.25s ease-out;
  }
  @keyframes fadeIn {
    from { opacity: 0; transform: translateY(8px); }
    to { opacity: 1; transform: translateY(0); }
  }
`;
