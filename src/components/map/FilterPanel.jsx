import React, { useMemo, useState } from 'react';

import {
  EMPTY_FILTERS, FACING_OPTIONS, STATUS_OPTIONS, AREA_UNITS,
  applyFilters, isEmpty, roadWidthOptions,
} from '../../lib/filters';
import { ACCENT, CANVAS, HAIR, MONO, MUTED } from '../../theme/tokens';

/* Filter panel (मराठी). Only what the person READS is Marathi. The values
   the filter works with (East, Booked, sq ft ...) stay exactly as they are
   in lib/filters.js, so the matching logic and the admin data are untouched. */

/* Devanagari fonts first, so Marathi never falls back to boxy glyphs */
const MR = "'Noto Sans Devanagari', 'Nirmala UI', 'Mangal', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";

/* ── MARATHI TEXT ──────────────────────────────────────────────────── */
const T = {
  title: 'फिल्टर',
  dialog: 'प्लॉट फिल्टर',
  close: 'फिल्टर बंद करा',
  all: 'सर्व',
  of: 'पैकी',
  areaRange: 'क्षेत्रफळ श्रेणी',
  roadWidth: 'रस्त्याची रुंदी',
  facing: 'मुख (दिशा)',
  status: 'स्थिती',
  min: 'किमान',
  max: 'कमाल',
  to: 'ते',
  available: 'उपलब्ध',
  booked: 'बुक',
  sold: 'विकले गेले',
  clear: 'साफ करा',
  apply: 'फिल्टर लावा',
  metre: 'मी',
  sqft: 'चौ. फूट',
  sqm: 'चौ. मी.',
};

/* ── MARATHI NUMBERS ───────────────────────────────────────────────────
   Set false to keep 0-9 digits and only translate the words. */
const MARATHI_DIGITS = true;
const DEVA = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'];
const dg = (s) => (MARATHI_DIGITS ? String(s).replace(/\d/g, (d) => DEVA[d]) : String(s));

/* Direction names. "East", "north-east", "NE facing" all resolve to one key. */
const FACING_MR = {
  n: 'उत्तर', north: 'उत्तर',
  ne: 'ईशान्य', northeast: 'ईशान्य',
  e: 'पूर्व', east: 'पूर्व',
  se: 'आग्नेय', southeast: 'आग्नेय',
  s: 'दक्षिण', south: 'दक्षिण',
  sw: 'नैऋत्य', southwest: 'नैऋत्य',
  w: 'पश्चिम', west: 'पश्चिम',
  nw: 'वायव्य', northwest: 'वायव्य',
};
const facingLabel = (f) => {
  const k = String(f).toLowerCase().replace(/facing/g, '').replace(/[^a-z]/g, '');
  const m = FACING_MR[k];
  return m ? `${m}मुखी` : String(f);
};

/* Area unit label, whatever way lib/filters.js spells the unit
   ("sq ft", "sqft", "ft²", "sq m", "m²" ...). Anything else shows as is. */
const unitLabel = (u) => {
  const s = String(u).toLowerCase();
  if (/ft|feet|foot/.test(s)) return T.sqft;
  if (/\bm\b|m2|m²|meter|metre|sqm|sq\.?\s*m/.test(s)) return T.sqm;
  return String(u);
};

/* Status filter shows four choices: All, Available, Booked, Sold.
   Each one is matched to the real value in STATUS_OPTIONS by name, so
   lib/filters.js needs no change. If your list spells them differently,
   edit the three patterns below. */
const pick = (re, fallback) => STATUS_OPTIONS.find((s) => re.test(s)) || fallback;
const AVAILABLE = pick(/avail/i, 'Available');
const BOOKED = pick(/book/i, 'Booked');
const SOLD = pick(/sold/i, 'Sold');

const Pill = ({ on, onClick, children }) => (
  <button
    type="button"
    onClick={onClick}
    aria-pressed={on}
    style={{
      font: `500 13px/1.2 ${MR}`,
      color: on ? CANVAS : 'inherit',
      background: on ? ACCENT : 'transparent',
      border: `1px solid ${on ? ACCENT : HAIR}`,
      borderRadius: 999,
      padding: '8px 13px',
      cursor: 'pointer',
      whiteSpace: 'nowrap',
    }}
  >
    {children}
  </button>
);

/* No letter-spacing and no upper-casing: both break Devanagari letters. */
const Section = ({ label, children }) => (
  <div style={{ display: 'grid', gap: 9 }}>
    <div style={{
      fontFamily: MR, fontSize: 13, fontWeight: 600, lineHeight: 1.3,
      letterSpacing: 0, color: MUTED,
    }}>
      {label}
    </div>
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>{children}</div>
  </div>
);

/**
 * Filters, staged then applied. The draft is local so trying a facing or
 * typing a range doesn't repaint the layout on every keystroke — only
 * "Apply filters" pushes a match set up to App.
 *
 * onApply(hits, draft): hits is a Set of plot names, or null when the
 * draft is empty. Same shape App already hands PlanMap as `matches`.
 *
 * Sits on the LEFT: DetailPanel owns the right edge, and App's zoomTo
 * already reserves 350px there when framing a plot.
 */
export default function FilterPanel({ plots, filters, onApply, onClose }) {
  const [draft, setDraft] = useState(filters || EMPTY_FILTERS);
  const set = (patch) => setDraft((d) => ({ ...d, ...patch }));

  const roads = useMemo(() => roadWidthOptions(plots), [plots]);

  const hits = useMemo(() => applyFilters(plots, draft), [plots, draft]);

  const total = useMemo(() => plots.filter((p) => !p.isRoad).length, [plots]);

  const field = {
    font: `400 14px/1.2 ${MR}`,
    color: 'inherit',
    background: 'transparent',
    border: `1px solid ${HAIR}`,
    borderRadius: 9,
    padding: '10px 11px',
    width: '100%',
    minWidth: 0,
  };

  return (
    <div
      className="filter-panel"
      lang="mr"
      role="dialog"
      aria-label={T.dialog}
      style={{
        position: 'absolute', top: 14, left: 14, zIndex: 7,
        width: 320, maxWidth: 'calc(100vw - 28px)', maxHeight: 'calc(100% - 28px)',
        display: 'flex', flexDirection: 'column',
        background: CANVAS,
        border: `1px solid ${HAIR}`,
        borderRadius: 14,
        boxShadow: '0 20px 50px rgba(0,0,0,0.5)',
        overflow: 'hidden',
        fontFamily: MR,
      }}
    >
      <style>{`
        .filter-panel .fp-body::-webkit-scrollbar { width: 5px; }
        .filter-panel .fp-body::-webkit-scrollbar-thumb {
          background: ${HAIR}; border-radius: 3px;
        }

        /* Tablet / small laptop: keep floating panel, just narrower & tighter */
        @media (max-width: 900px) {
          .filter-panel {
            width: min(300px, calc(100vw - 24px)) !important;
            top: 12px !important; left: 12px !important;
          }
        }

        /* Phone landscape / small tablet: shrink further, tighten paddings */
        @media (max-width: 640px) {
          .filter-panel {
            top: auto !important; left: 8px !important; right: 8px;
            bottom: 8px; width: auto !important; max-height: 78% !important;
          }
          .filter-panel .fp-header {
            padding: 12px 14px 9px !important;
          }
          .filter-panel .fp-body {
            padding: 12px !important;
            gap: 14px !important;
          }
          .filter-panel .fp-footer {
            padding: 10px !important;
          }
        }

        /* Phone portrait: more of the sheet used. Text stays at 13px or
           more here: Devanagari at 12px is hard to read. */
        @media (max-width: 420px) {
          .filter-panel {
            left: 6px !important; right: 6px; bottom: 6px;
            max-height: 85% !important; border-radius: 12px !important;
          }
          .filter-panel .fp-title {
            font-size: 14px !important;
          }
          .filter-panel .fp-footer {
            grid-template-columns: 1fr 1.4fr !important;
          }
        }

        /* Very small phones */
        @media (max-width: 340px) {
          .filter-panel .fp-body {
            padding: 10px !important;
            gap: 12px !important;
          }
          .filter-panel .fp-footer button {
            padding: 10px 0 !important;
          }
        }

        /* Short viewports (landscape phones): cap sheet height sensibly */
        @media (max-height: 480px) {
          .filter-panel {
            max-height: 92% !important;
          }
        }
      `}</style>

      <header
        className="fp-header"
        style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '14px 16px 11px', borderBottom: `1px solid ${HAIR}`,
        }}
      >
        <div
          className="fp-title"
          style={{
            fontFamily: MR, fontSize: 15, fontWeight: 700, lineHeight: 1.2,
            letterSpacing: 0, color: ACCENT,
          }}
        >
          {T.title}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span style={{ fontFamily: MR, fontSize: 13, color: MUTED }}>
            {dg(hits ? hits.size : total)} {T.of} {dg(total)}
          </span>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label={T.close}
              style={{
                font: `400 18px/1 ${MONO}`, color: MUTED,
                background: 'none', border: 'none', cursor: 'pointer', padding: 2,
              }}
            >
              &times;
            </button>
          )}
        </div>
      </header>

      <div
        className="fp-body"
        style={{
          display: 'grid', gap: 18, padding: 16,
          overflowY: 'auto', overscrollBehavior: 'contain',
        }}
      >
        <Section label={T.areaRange}>
          <div style={{ display: 'flex', gap: 7, width: '100%' }}>
            {AREA_UNITS.map((u) => (
              <Pill key={u} on={draft.unit === u} onClick={() => set({ unit: u })}>
                {unitLabel(u)}
              </Pill>
            ))}
          </div>
          <div style={{
            display: 'grid', gridTemplateColumns: '1fr auto 1fr',
            alignItems: 'center', gap: 9, width: '100%',
          }}>
            <input
              style={field}
              type="number"
              inputMode="decimal"
              min="0"
              placeholder={T.min}
              aria-label={`${T.min} ${T.areaRange} (${unitLabel(draft.unit)})`}
              value={draft.min}
              onChange={(e) => set({ min: e.target.value })}
            />
            <span style={{ fontFamily: MR, fontSize: 13, color: MUTED }}>{T.to}</span>
            <input
              style={field}
              type="number"
              inputMode="decimal"
              min="0"
              placeholder={T.max}
              aria-label={`${T.max} ${T.areaRange} (${unitLabel(draft.unit)})`}
              value={draft.max}
              onChange={(e) => set({ max: e.target.value })}
            />
          </div>
        </Section>

        {roads.length > 0 && (
          <Section label={T.roadWidth}>
            <Pill on={draft.road === 'All'} onClick={() => set({ road: 'All' })}>{T.all}</Pill>
            {roads.map((w) => (
              <Pill
                key={w}
                on={String(draft.road) === String(w)}
                onClick={() => set({ road: w })}
              >
                {dg(w)} {T.metre}
              </Pill>
            ))}
          </Section>
        )}

        <Section label={T.facing}>
          <Pill on={draft.facing === 'All'} onClick={() => set({ facing: 'All' })}>{T.all}</Pill>
          {FACING_OPTIONS.map((f) => (
            <Pill key={f} on={draft.facing === f} onClick={() => set({ facing: f })}>
              {facingLabel(f)}
            </Pill>
          ))}
        </Section>

        <Section label={T.status}>
          <Pill on={draft.status === 'All'} onClick={() => set({ status: 'All' })}>{T.all}</Pill>
          <Pill on={draft.status === AVAILABLE} onClick={() => set({ status: AVAILABLE })}>
            {T.available}
          </Pill>
          <Pill on={draft.status === BOOKED} onClick={() => set({ status: BOOKED })}>
            {T.booked}
          </Pill>
          <Pill on={draft.status === SOLD} onClick={() => set({ status: SOLD })}>
            {T.sold}
          </Pill>
        </Section>
      </div>

      <footer
        className="fp-footer"
        style={{
          display: 'grid', gridTemplateColumns: '1fr 1.6fr', gap: 9,
          padding: 12, borderTop: `1px solid ${HAIR}`,
        }}
      >
        <button
          type="button"
          onClick={() => { setDraft(EMPTY_FILTERS); onApply(null, EMPTY_FILTERS); }}
          disabled={isEmpty(draft)}
          style={{
            font: `500 14px/1.2 ${MR}`,
            color: isEmpty(draft) ? MUTED : 'inherit',
            background: 'transparent',
            border: `1px solid ${HAIR}`,
            borderRadius: 10, padding: '11px 0',
            cursor: isEmpty(draft) ? 'default' : 'pointer',
          }}
        >
          {T.clear}
        </button>
        <button
          type="button"
          onClick={() => onApply(hits, draft)}
          style={{
            font: `600 14px/1.2 ${MR}`, color: CANVAS,
            background: ACCENT, border: `1px solid ${ACCENT}`,
            borderRadius: 10, padding: '11px 0', cursor: 'pointer',
          }}
        >
          {T.apply}
        </button>
      </footer>
    </div>
  );
}