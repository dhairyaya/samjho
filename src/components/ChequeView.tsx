'use client';

import { useEffect, useState, type CSSProperties } from 'react';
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
import { RecheckNotice } from './RecheckNotice';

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
  const fields = content.fields;
  const boardHeight = getChequeBoardHeight(fields.map((field) => field.order));

  const selectField = (fieldId: string) => {
    stopPlayingAudio();
    setSelectedId(fieldId);
  };

  return (
    <article className="cheque-page" data-testid="cheque-page">
      <header className="cheque-head">
        <h1 className="page-title">{t('chequeHeading')}</h1>
        <p className="page-lead">{t('chequeLead')}</p>
      </header>

      <div className="cheque-layout">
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
                    selected={field.id === selectedId}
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
              const selected = field.id === selectedId;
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

          <div
            id="tip-panel"
            className="cheque-tip-panel"
            data-testid="tip-panel"
            hidden
          />
        </section>
      </div>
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
