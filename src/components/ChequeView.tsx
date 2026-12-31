'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { useI18n } from '@/i18n/I18nProvider';
import { pickLocalizedText } from '@/lib/checklistContent';
import { stopPlayingAudio } from '@/lib/audioStop';
import {
  CHEQUE_BOARD_WIDTH,
  getChequeBoardHeight,
  getChequeGeometry,
  hotspotPercentStyle,
  layoutChequeLabel,
} from '@/lib/chequeDiagram';
import { sanitizeChequeContent } from '@/lib/chequeContent';
import { getTestInjectedChequeSelection } from '@/lib/chequeTestBridge';
import type {
  FeatureSelection,
  SelectedChequeContent,
} from '@/lib/featureAvailability';
import type { VerifiedChequeField } from '@/lib/contentGuard';
import { ChequeAudioPlayer } from './ChequeAudioPlayer';
import { RecheckNotice } from './RecheckNotice';
import { SourcesFooter } from './SourcesFooter';

type ChequeViewProps = {
  initialSelection?: FeatureSelection<SelectedChequeContent>;
};

export function ChequeView({ initialSelection }: ChequeViewProps) {
  const [selection, setSelection] =
    useState<FeatureSelection<SelectedChequeContent> | null>(
      initialSelection ?? null,
    );

  useEffect(() => {
    const injected = getTestInjectedChequeSelection();
    if (injected !== null) setSelection(injected);
  }, []);

  if (!selection || !selection.available) {
    return <RecheckNotice />;
  }

  const content = sanitizeChequeContent(selection.content);
  if (!content) {
    return <RecheckNotice />;
  }

  return <ChequeContent content={content} />;
}

function ChequeContent({ content }: { content: SelectedChequeContent }) {
  const { t, locale } = useI18n();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState('');
  const regionRef = useRef<HTMLDivElement | null>(null);
  const panelRef = useRef<HTMLElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const closeTipRef = useRef<() => void>(() => {});
  const focusCloseRef = useRef(false);
  const fields = content.fields;
  const boardHeight = getChequeBoardHeight(fields.map((field) => field.order));
  const audioActive =
    content.audioMode === 'active' &&
    content.listenAvailable &&
    !content.waivers.d5;

  const selectedField = selectedId
    ? fields.find((field) => field.id === selectedId) ?? null
    : null;
  const selectedName = selectedField
    ? pickLocalizedText(selectedField.name, locale)
    : null;
  const selectedText = selectedField
    ? pickLocalizedText(selectedField.text, locale)
    : null;
  const selectedMistake = selectedField
    ? pickLocalizedText(selectedField.mistake, locale)
    : null;
  const tip =
    selectedField && selectedName && selectedText && selectedMistake
      ? {
          id: selectedField.id,
          name: selectedName,
          text: selectedText,
          mistake: selectedMistake,
        }
      : null;
  const activeId = tip ? tip.id : null;
  const activeIndex =
    activeId === null
      ? -1
      : fields.findIndex((field) => field.id === activeId);
  const nextField =
    activeIndex >= 0 ? fields[activeIndex + 1] ?? null : null;
  const nextName = nextField
    ? pickLocalizedText(nextField.name, locale)
    : null;

  const selectField = (fieldId: string) => {
    if (fieldId === activeId) return;
    const field = fields.find((entry) => entry.id === fieldId);
    if (!field) return;
    const name = pickLocalizedText(field.name, locale);
    const text = pickLocalizedText(field.text, locale);
    const mistake = pickLocalizedText(field.mistake, locale);
    if (!name || !text || !mistake) return;
    stopPlayingAudio();
    setSelectedId(fieldId);
    setAnnouncement(t('chequeTipOpened', { name }));
  };

  const closeTip = () => {
    if (!tip) return;
    const active = typeof document !== 'undefined' ? document.activeElement : null;
    const panel = panelRef.current;
    const focusWasInPanel =
      panel !== null &&
      active !== null &&
      typeof Node !== 'undefined' &&
      active instanceof Node &&
      panel.contains(active);
    const fieldId = tip.id;
    stopPlayingAudio();
    setSelectedId(null);
    setAnnouncement('');
    focusCloseRef.current = false;
    if (focusWasInPanel && typeof document !== 'undefined') {
      const owner = document.getElementById(`field-btn-${fieldId}`);
      if (owner instanceof HTMLElement) {
        owner.focus({ preventScroll: true });
      }
    }
  };
  closeTipRef.current = closeTip;

  const openNextField = () => {
    if (!tip || !nextField || !nextName) return;
    stopPlayingAudio();
    if (activeIndex + 1 === fields.length - 1) {
      focusCloseRef.current = true;
    }
    setSelectedId(nextField.id);
    setAnnouncement(t('chequeTipOpened', { name: nextName }));
  };

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;
    root.setAttribute('data-audio', audioActive ? 'active' : 'text-only');
    return () => {
      root.removeAttribute('data-audio');
    };
  }, [audioActive]);

  // If the selected field disappears from the verified list (for example when
  // its recheck date passes), close the panel rather than showing a stale tip.
  useEffect(() => {
    if (selectedId === null) return;
    if (fields.some((field) => field.id === selectedId)) return;
    stopPlayingAudio();
    setSelectedId(null);
    setAnnouncement('');
    focusCloseRef.current = false;
  }, [fields, selectedId]);

  // Reveal rule: only when no part of the panel is in the viewport, scroll
  // instantly so the heading and top of the tip are visible. Deferring to the
  // next frame lets a touch tap finish without the browser retargeting focus
  // during the gesture. Never move focus.
  useEffect(() => {
    if (activeId === null) return;
    if (typeof window === 'undefined' || typeof document === 'undefined') return;
    const panel = panelRef.current;
    if (!panel || typeof panel.getBoundingClientRect !== 'function') return;
    let cancelled = false;
    const reveal = () => {
      if (cancelled || panel.hidden) return;
      const rect = panel.getBoundingClientRect();
      const viewHeight = window.innerHeight || document.documentElement.clientHeight || 0;
      const viewWidth = window.innerWidth || document.documentElement.clientWidth || 0;
      const anyVisible =
        rect.bottom > 0 &&
        rect.top < viewHeight &&
        rect.right > 0 &&
        rect.left < viewWidth;
      if (anyVisible) return;
      if (typeof panel.scrollIntoView === 'function') {
        panel.scrollIntoView({ behavior: 'auto', block: 'start', inline: 'nearest' });
      }
    };
    if (typeof window.requestAnimationFrame === 'function') {
      const frameId = window.requestAnimationFrame(reveal);
      return () => {
        cancelled = true;
        if (typeof window.cancelAnimationFrame === 'function') {
          window.cancelAnimationFrame(frameId);
        }
      };
    }
    const timer = window.setTimeout(reveal, 0);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [activeId]);

  // Escape closes from anywhere inside the walkthrough region (drawing,
  // list or panel). The listener is on the document so the drawing source
  // stays free of keyboard handlers.
  useEffect(() => {
    if (activeId === null || typeof document === 'undefined') return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      const region = regionRef.current;
      if (!region) return;
      const active = document.activeElement;
      if (
        !active ||
        typeof Node === 'undefined' ||
        !(active instanceof Node) ||
        !region.contains(active)
      ) {
        return;
      }
      event.preventDefault();
      closeTipRef.current();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [activeId]);

  useEffect(() => {
    if (activeId === null || !focusCloseRef.current) return;
    focusCloseRef.current = false;
    closeButtonRef.current?.focus({ preventScroll: true });
  }, [activeId]);

  return (
    <article className="cheque-page" data-testid="cheque-page">
      <header className="cheque-head">
        <h1 className="page-title">{t('chequeHeading')}</h1>
        <p className="page-lead">{t('chequeLead')}</p>
      </header>

      <div className="cheque-layout" ref={regionRef}>
        <div className="cheque-drawing-block">
          <p className="cheque-sample-label" data-testid="sample-label">
            <strong>{t('chequeSampleLabel')}</strong>
          </p>

          <figure className="cheque-figure" data-testid="cheque-figure">
            <div
              className="cheque-drawing"
              data-testid="cheque-drawing"
              data-board-height={boardHeight}
            >
              <svg
                className="cheque-svg"
                role="img"
                aria-labelledby="cheque-title cheque-desc"
                viewBox={`0 0 ${CHEQUE_BOARD_WIDTH} ${boardHeight}`}
                data-testid="cheque-svg"
                focusable="false"
              >
                <title id="cheque-title">{t('chequeSvgTitle')}</title>
                <desc id="cheque-desc">{t('chequeSvgDesc')}</desc>
                <rect
                  className="cheque-svg__paper"
                  x="6"
                  y="4"
                  width="628"
                  height={boardHeight - 8}
                  rx="14"
                />
                <text
                  className="cheque-svg__sample-mark"
                  aria-hidden="true"
                  x="320"
                  y="310"
                  fontSize={92}
                  textAnchor="middle"
                  transform="rotate(-14 320 310)"
                >
                  {t('chequeSampleMark')}
                </text>

                {fields.map((field) => (
                  <ChequeDrawnField
                    key={field.id}
                    field={field}
                    locale={locale}
                    selected={field.id === activeId}
                  />
                ))}
              </svg>

              {fields.map((field) => {
                const geometry = getChequeGeometry(field.order);
                if (!geometry) return null;
                const style = hotspotPercentStyle(
                  geometry.hotspot,
                  boardHeight,
                ) as CSSProperties;
                return (
                  <span
                    key={field.id}
                    className="cheque-hotspot"
                    data-testid={`hotspot-${field.id}`}
                    data-field-id={field.id}
                    aria-hidden="true"
                    style={style}
                    onPointerDown={(event) => {
                      if (event.pointerType !== 'touch') event.preventDefault();
                    }}
                    onMouseDown={(event) => event.preventDefault()}
                    onPointerUp={(event) => {
                      if (event.pointerType !== 'touch') event.preventDefault();
                      selectField(field.id);
                    }}
                    onClick={(event) => {
                      // Pointer selection already happened on pointerup.
                      if (event.detail === 0) selectField(field.id);
                    }}
                  />
                );
              })}
            </div>

            <figcaption
              className="cheque-disclaimer"
              data-testid="cheque-disclaimer"
            >
              {t('chequeDisclaimer')}
            </figcaption>
          </figure>
        </div>

        <section
          className="cheque-fields"
          aria-labelledby="cheque-fields-heading"
        >
          <h2 id="cheque-fields-heading" className="cheque-fields__heading">
            {t('chequeFieldsHeading')}
          </h2>
          <p className="cheque-fields__hint">{t('chequeListHint')}</p>

          <ul className="cheque-field-list" data-testid="field-list">
            {fields.map((field, index) => {
              const selected = field.id === activeId;
              const name =
                pickLocalizedText(field.name, locale) ?? field.id;
              const numeral = String(index + 1).padStart(2, '0');
              return (
                <li key={field.id} className="cheque-field-list__item">
                  <button
                    type="button"
                    id={`field-btn-${field.id}`}
                    className="cheque-field-btn"
                    data-testid={`field-btn-${field.id}`}
                    aria-expanded={selected}
                    aria-controls="tip-panel"
                    onClick={() => selectField(field.id)}
                  >
                    <span
                      className="cheque-field-btn__num"
                      aria-hidden="true"
                    >
                      {numeral}
                    </span>
                    <span className="cheque-field-btn__label">{name}</span>
                    {selected ? (
                      <span
                        className="cheque-field-btn__selected"
                        data-testid="selected-marker"
                        aria-hidden="true"
                      >
                        {t('chequeSelectedLabel')}
                      </span>
                    ) : null}
                    <svg
                      className="cheque-field-btn__chevron"
                      aria-hidden="true"
                      focusable="false"
                      viewBox="0 0 24 24"
                      width="20"
                      height="20"
                    >
                      <path
                        d="M6 9l6 6 6-6"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </button>
                </li>
              );
            })}
          </ul>

          <section
            id="tip-panel"
            ref={panelRef}
            className="cheque-tip-panel"
            data-testid="tip-panel"
            aria-labelledby="tip-heading"
            hidden={tip === null}
          >
            {tip ? (
              <>
                <p className="cheque-tip-panel__eyebrow">
                  {t('chequeTipEyebrow')}
                </p>
                <h2 id="tip-heading" className="cheque-tip-panel__heading">
                  {tip.name}
                </h2>
                <p className="cheque-tip-panel__text" data-testid="tip-text">
                  {tip.text}
                </p>
                <div
                  className="cheque-tip-mistake"
                  data-testid="tip-common-mistake"
                >
                  <p className="cheque-tip-mistake__label">
                    {t('chequeCommonMistake')}
                  </p>
                  <p className="cheque-tip-mistake__text" data-testid="tip-mistake">
                    {tip.mistake}
                  </p>
                </div>
                <div className="cheque-tip-actions" data-testid="tip-actions">
                  {audioActive ? (
                    <ChequeAudioPlayer
                      fieldId={tip.id}
                      audio={content.audio}
                      locale={locale}
                    />
                  ) : null}
                  {nextField && nextName ? (
                    <button
                      type="button"
                      className="cheque-tip-action cheque-tip-action--next"
                      data-testid="tip-next"
                      aria-label={t('chequeNextFieldName', { name: nextName })}
                      onClick={openNextField}
                    >
                      <span>{t('chequeNextFieldLabel')}</span>
                      <svg
                        className="cheque-tip-action__chevron"
                        aria-hidden="true"
                        focusable="false"
                        viewBox="0 0 24 24"
                        width="20"
                        height="20"
                      >
                        <path
                          d="M9 6l6 6-6 6"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </button>
                  ) : null}
                  <button
                    type="button"
                    ref={closeButtonRef}
                    className="cheque-tip-action cheque-tip-action--close"
                    data-testid="tip-close"
                    onClick={closeTip}
                  >
                    {t('chequeClose')}
                  </button>
                </div>
              </>
            ) : null}
          </section>
          <div
            id="tip-status"
            className="visually-hidden"
            role="status"
            aria-live="polite"
            aria-atomic="true"
            data-testid="tip-status"
          >
            {announcement}
          </div>
        </section>
      </div>

      <SourcesFooter
        sources={content.sources}
        locale={locale}
        showLeavingNotice
      />
    </article>
  );
}

function ChequeDrawnField({
  field,
  locale,
  selected,
}: {
  field: VerifiedChequeField;
  locale: 'en-IN' | 'hi-IN';
  selected: boolean;
}) {
  const geometry = getChequeGeometry(field.order);
  if (!geometry) return null;
  const label = pickLocalizedText(field.name, locale) ?? '';
  const layout = layoutChequeLabel(label, geometry);
  const id = field.id;
  const slot = field.order;

  return (
    <g
      className="cheque-svg__field"
      data-testid={`cheque-drawn-${id}`}
      data-field-id={id}
    >
      {selected ? (
        <>
          <rect
            className="cheque-svg__highlight"
            data-testid="cheque-selected-highlight"
            x={layout.highlight.x}
            y={layout.highlight.y}
            width={layout.highlight.w}
            height={layout.highlight.h}
            rx="6"
          />
          <rect
            className="cheque-svg__selected-outline"
            data-testid="cheque-selected-outline"
            x={geometry.outline.x}
            y={geometry.outline.y}
            width={geometry.outline.w}
            height={geometry.outline.h}
            rx="8"
          />
        </>
      ) : null}

      {layout.lines.map((line, index) => (
        <text
          key={`${index}-${line}`}
          className="cheque-svg__label"
          x={geometry.label.x}
          y={geometry.label.baseline + index * layout.lineHeight}
          fontSize={layout.fontSize}
        >
          {line}
        </text>
      ))}

      {slot === 5 ? (
        <>
          <rect
            className="cheque-svg__line"
            x="20"
            y="24"
            width="26"
            height="32"
            rx="2"
          />
          <line className="cheque-svg__line" x1="20" y1="24" x2="46" y2="56" />
          <line className="cheque-svg__line" x1="46" y1="24" x2="20" y2="56" />
        </>
      ) : null}

      {slot === 1 ? (
        <line className="cheque-svg__line" x1="228" y1="92" x2="396" y2="92" />
      ) : null}

      {slot === 2 ? (
        <line className="cheque-svg__line" x1="24" y1="204" x2="616" y2="204" />
      ) : null}

      {slot === 4 ? (
        <line className="cheque-svg__line" x1="24" y1="314" x2="382" y2="314" />
      ) : null}

      {slot === 3 ? (
        <line className="cheque-svg__line" x1="424" y1="314" x2="616" y2="314" />
      ) : null}

      {slot === 6 ? (
        <line className="cheque-svg__line" x1="414" y1="424" x2="616" y2="424" />
      ) : null}

      {slot === 7 ? (
        <text className="cheque-svg__fictional" x="430" y="88" fontSize={26}>
          000000
        </text>
      ) : null}

      {slot === 8 ? (
        <text className="cheque-svg__fictional" x="24" y="524" fontSize={26}>
          000000000 000 000000
        </text>
      ) : null}
    </g>
  );
}
