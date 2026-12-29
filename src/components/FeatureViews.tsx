'use client';

import { useI18n } from '@/i18n/I18nProvider';

export function ChecklistView() {
  const { t } = useI18n();
  return (
    <article className="page-column prose-column">
      <h1 className="page-title">{t('checklistHeading')}</h1>
      <p className="page-lead">{t('checklistLead')}</p>
    </article>
  );
}

export function ChequeView() {
  const { t } = useI18n();
  return (
    <article className="page-column prose-column">
      <h1 className="page-title">{t('chequeHeading')}</h1>
      <p className="page-lead">{t('chequeLead')}</p>
    </article>
  );
}

export function SchemesView() {
  const { t } = useI18n();
  return (
    <article className="page-column prose-column">
      <h1 className="page-title">{t('schemesHeading')}</h1>
      <p className="page-lead">{t('schemesLead')}</p>
    </article>
  );
}
