import { LitElement, html } from 'lit';
import { gsTokens } from '../shared/theme.js';
import { styles } from './styles.js';

export class GsBirthdayPicker extends LitElement {
  static properties = {
    // Public API
    showAge:        { type: Boolean, attribute: 'show-age' },
    minYear:        { type: Number,  attribute: 'min-year' },
    maxYear:        { type: Number,  attribute: 'max-year' },
    defaultDecade:  { type: Number,  attribute: 'default-decade' },
    value:          { type: String,  reflect: true },
    // Internal state
    step:           { type: String,  state: true },
    decadeStart:    { type: Number,  state: true },
    selectedYear:   { type: Number,  state: true },
    selectedMonth:  { type: Number,  state: true },
    selectedDay:    { type: Number,  state: true },
    monthExpanded:  { type: Boolean, state: true },
  };

  static styles = [gsTokens, styles];

  constructor() {
    super();
    this.showAge = true;
    this.minYear = 1930;
    this.maxYear = new Date().getFullYear();
    this.defaultDecade = null;
    this.value = '';
    this.step = 'year';
    this.selectedYear = null;
    this.selectedMonth = null;
    this.selectedDay = null;
    this.monthExpanded = true;
    this._scrollRaf = null;
  }

  connectedCallback() {
    super.connectedCallback();
    const currentYear = new Date().getFullYear();
    this.decadeStart = this.defaultDecade
      ?? Math.floor((currentYear - 30) / 10) * 10;

    // Parse initial value if provided
    if (this.value) this._parseValue(this.value);
  }

  // `value` is the one public input after mount: a complete ISO date jumps to
  // the month/day step showing that day, '' goes back to the year step, and
  // anything else is ignored. A value equal to the picker's own date is the
  // echo of a tap (or the reflected attribute) and changes nothing.
  willUpdate(changed) {
    if (!changed.has('value') || changed.get('value') === undefined) return;
    if (this.value === this._formattedDate) return;
    if (!this.value) this._resetToYear();
    else this._parseValue(this.value);
  }

  /** Clear the selection and return to the year step, without an event. */
  reset() {
    this.value = '';
    this._resetToYear();
  }

  // The rail is laid out in CSS, so its scroll position only exists after a
  // render. Park it on the current decade on first paint and after any change
  // that came from outside the rail (a parsed `value`, a new min/max).
  firstUpdated() {
    if (this.step === 'year') this._scrollToDecade(this.decadeStart, 'auto');
  }

  // Only a step change re-parks the rail. Reacting to `decadeStart` here would
  // fight the scroll listener that sets it — scroll -> state -> scroll is a
  // loop with no fixed point while the box is being resized.
  updated(changed) {
    if (changed.has('step') && this.step === 'year') {
      this._scrollToDecade(this.decadeStart, 'auto');
    }
  }

  // --- Computed ---
  get _currentYear() { return new Date().getFullYear(); }
  get _minDecade() { return Math.floor(this.minYear / 10) * 10; }
  get _maxDecade() { return Math.floor(this.maxYear / 10) * 10; }

  get _monthNames() {
    return ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
            'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  }
  get _monthFullNames() {
    return ['January', 'February', 'March', 'April', 'May', 'June',
            'July', 'August', 'September', 'October', 'November', 'December'];
  }
  get _dayNames() { return ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']; }

  get _daysInMonth() {
    if (this.selectedYear == null || this.selectedMonth == null) return 0;
    return new Date(this.selectedYear, this.selectedMonth + 1, 0).getDate();
  }
  get _firstDayOfWeek() {
    if (this.selectedYear == null || this.selectedMonth == null) return 0;
    return new Date(this.selectedYear, this.selectedMonth, 1).getDay();
  }
  get _isComplete() {
    return this.selectedYear != null && this.selectedMonth != null && this.selectedDay != null;
  }
  get _age() {
    if (!this._isComplete) return null;
    const today = new Date();
    let age = today.getFullYear() - this.selectedYear;
    const m = today.getMonth() - this.selectedMonth;
    if (m < 0 || (m === 0 && today.getDate() < this.selectedDay)) age--;
    return age;
  }
  get _formattedDate() {
    if (!this._isComplete) return '';
    return `${this.selectedYear}-${String(this.selectedMonth + 1).padStart(2, '0')}-${String(this.selectedDay).padStart(2, '0')}`;
  }
  get _displayDate() {
    if (!this._isComplete) return '';
    return `${this._monthFullNames[this.selectedMonth]} ${this.selectedDay}, ${this.selectedYear}`;
  }

  // --- Value parsing ---
  _parseValue(v) {
    const match = String(v).match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!match) return;
    const [, y, m, d] = match.map(Number);
    if (m < 1 || m > 12 || d < 1 || d > new Date(y, m, 0).getDate()) return;
    this.selectedYear = y;
    this.selectedMonth = m - 1;
    this.selectedDay = d;
    this.decadeStart = Math.floor(y / 10) * 10;
    this.monthExpanded = false;
    this.step = 'monthday';
  }

  // --- Decade navigation ---
  _decades() {
    const d = [];
    for (let i = this._minDecade; i <= this._maxDecade; i += 10) d.push(i);
    return d;
  }
  _decadeIndex() { return this._decades().indexOf(this.decadeStart); }
  _goPrevDecade() { if (this.decadeStart > this._minDecade) this._goToDecade(this.decadeStart - 10); }
  _goNextDecade() { if (this.decadeStart < this._maxDecade) this._goToDecade(this.decadeStart + 10); }

  // The rail is the source of truth: a button or a dot moves it and the scroll
  // listener updates `decadeStart` from where it lands, so the label can never
  // name a decade the rail is not showing. The direct assignment is only for
  // the case where there is no rail to move yet.
  _goToDecade(d) {
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
    if (!this._scrollToDecade(d, reduce ? 'auto' : 'smooth')) this.decadeStart = d;
  }

  get _scroller() { return this.renderRoot?.querySelector('.decade-swipe-area'); }

  // The decade rail is a real scroll-snap carousel, so a button or a dot has
  // to move the scroller rather than swap the page under it — otherwise the
  // label says one decade and the rail shows another.
  // Returns whether it actually moved the rail.
  _scrollToDecade(d, behavior = 'auto') {
    const el = this._scroller;
    const idx = this._decades().indexOf(d);
    // A zero-width rail (not laid out yet, or a collapsed host) would divide
    // the listener's page maths by zero and walk `decadeStart` off the end.
    if (!el || idx < 0 || !el.clientWidth) return false;
    const left = idx * el.clientWidth;
    if (Math.abs(el.scrollLeft - left) < 1) return false;
    el.scrollTo({ left, behavior });
    return true;
  }

  // Scroll is the source of truth while the finger is down: the label and the
  // dots follow the rail, so a half-swipe that rubber-bands back never leaves
  // them disagreeing with what is on screen.
  _onDecadeScroll(e) {
    const el = e.currentTarget;
    if (this._scrollRaf) return;
    this._scrollRaf = requestAnimationFrame(() => {
      this._scrollRaf = null;
      if (!el.isConnected || !el.clientWidth) return;
      const decades = this._decades();
      const idx = Math.max(0, Math.min(decades.length - 1, Math.round(el.scrollLeft / el.clientWidth)));
      if (decades[idx] !== this.decadeStart) this.decadeStart = decades[idx];
    });
  }

  // --- Selections ---
  _selectYear(y) {
    this.selectedYear = y;
    this.selectedMonth = null;
    this.selectedDay = null;
    this.monthExpanded = true;
    this.step = 'monthday';
    this.value = '';
    this._emitChanged();
  }

  _selectMonthFromGrid(m) {
    this.selectedMonth = m;
    this.selectedDay = null;
    this.monthExpanded = false;
    this.value = '';
    this._emitChanged();
  }

  _expandMonths() {
    this.monthExpanded = true;
  }

  _selectDay(d) {
    this.selectedDay = d;
    this.value = this._formattedDate;
    this._emitChanged();
    this._emitSelected();
  }

  // --- Events ---
  _emitChanged() {
    this.dispatchEvent(new CustomEvent('gs-birthday-changed', {
      detail: {
        year: this.selectedYear,
        month: this.selectedMonth != null ? this.selectedMonth + 1 : null,
        day: this.selectedDay,
      },
      bubbles: true, composed: true,
    }));
  }

  _emitSelected() {
    if (!this._isComplete) return;
    this.dispatchEvent(new CustomEvent('gs-birthday-selected', {
      detail: {
        year: this.selectedYear,
        month: this.selectedMonth + 1,
        day: this.selectedDay,
        date: new Date(this.selectedYear, this.selectedMonth, this.selectedDay),
        iso: this._formattedDate,
        age: this._age,
      },
      bubbles: true, composed: true,
    }));
  }

  _goBackToYear() {
    this.step = 'year';
    this.selectedMonth = null;
    this.selectedDay = null;
    this.monthExpanded = true;
    this.value = '';
  }

  _resetToYear() {
    this.selectedYear = null;
    this.selectedMonth = null;
    this.selectedDay = null;
    this.monthExpanded = true;
    this.step = 'year';
  }

  // --- Render ---
  _renderYearStep() {
    const decades = this._decades();
    const idx = this._decadeIndex();

    return html`
      <div class="year-step fade-in">
        <div class="decade-nav">
          <button class="decade-step prev"
                  @click=${this._goPrevDecade}
                  ?disabled=${idx <= 0}
                  aria-label="Go to ${this.decadeStart - 10}s">
            <span class="decade-step-arrow">&#8249;</span>
            <span class="decade-step-label">${this.decadeStart - 10}s</span>
          </button>
          <span class="decade-label">${this.decadeStart}s</span>
          <button class="decade-step next"
                  @click=${this._goNextDecade}
                  ?disabled=${idx >= decades.length - 1}
                  aria-label="Go to ${this.decadeStart + 10}s">
            <span class="decade-step-label">${this.decadeStart + 10}s</span>
            <span class="decade-step-arrow">&#8250;</span>
          </button>
        </div>
        <div class="swipe-dots">
          ${decades.map((d, i) => html`
            <div class="swipe-dot ${i === idx ? 'active' : ''}" @click=${() => this._goToDecade(d)}></div>
          `)}
        </div>
        <div class="decade-swipe-area" @scroll=${this._onDecadeScroll}>
          ${decades.map(d => html`
            <div class="decade-page">
              ${Array.from({ length: 10 }, (_, i) => d + i).map(y => html`
                <button class="year-btn ${y > this.maxYear ? 'future' : ''}"
                  tabindex=${d === this.decadeStart ? '0' : '-1'}
                  @click=${() => this._selectYear(y)}>${y}</button>
              `)}
            </div>
          `)}
        </div>
      </div>
    `;
  }

  _renderMonthDayStep() {
    const expanded = this.monthExpanded;

    return html`
      <div class="monthday-step">
        ${expanded ? html`
          <div class="month-expanded fade-in">
            ${this._monthNames.map((name, i) => html`
              <button class="month-grid-btn ${this.selectedMonth === i ? 'selected' : ''}"
                @click=${() => this._selectMonthFromGrid(i)}>${name}</button>
            `)}
          </div>
        ` : null}

        ${!expanded && this.selectedMonth != null ? html`
          <div class="day-panel">
            ${this._renderDayGrid()}
          </div>
        ` : null}
      </div>
    `;
  }

  _renderDayGrid() {
    const totalDays = this._daysInMonth;
    const firstDay = this._firstDayOfWeek;
    const today = new Date();
    const cells = [];
    for (let i = 0; i < firstDay; i++) cells.push(html`<div class="day-cell empty"></div>`);
    for (let d = 1; d <= totalDays; d++) {
      const isToday = d === today.getDate()
        && this.selectedMonth === today.getMonth()
        && this.selectedYear === today.getFullYear();
      const isSel = d === this.selectedDay;
      cells.push(html`
        <button class="day-cell ${isSel ? 'selected' : ''} ${isToday ? 'today' : ''}"
          @click=${() => this._selectDay(d)}>${d}</button>
      `);
    }
    return html`
      <div class="day-header">${this._dayNames.map(n => html`<span>${n}</span>`)}</div>
      <div class="day-grid fade-in">${cells}</div>
    `;
  }

  render() {
    return html`
      <div class="container">
        <div class="header">
          ${this.step === 'year'
            ? html`
                <span class="header-label">Step 1 \u00b7 Select Year</span>
                ${this.selectedYear != null ? html`<span class="header-value">${this.selectedYear}</span>` : null}
              `
            : html`
                <button class="header-back" @click=${this._goBackToYear}>\u2190 ${this.selectedYear}</button>
                ${!this.monthExpanded && this.selectedMonth != null
                  ? html`<button class="header-month" @click=${this._expandMonths}>
                      ${this._monthFullNames[this.selectedMonth]}
                      <span class="header-month-arrow">\u25be</span>
                    </button>`
                  : html`<span class="header-label">Select Month</span>`
                }
              `}
        </div>
        ${this.step === 'year' ? this._renderYearStep() : this._renderMonthDayStep()}
        ${this._isComplete ? html`
          <div class="result-bar fade-in">
            <span class="result-date">${this._displayDate}</span>
            ${this.showAge ? html`<span class="result-age">${this._age} years old</span>` : null}
          </div>
        ` : null}
      </div>
    `;
  }
}

customElements.define('gs-birthday-picker', GsBirthdayPicker);
