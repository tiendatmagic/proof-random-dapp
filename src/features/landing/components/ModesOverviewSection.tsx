import { useI18n } from '@/core/contexts/i18n.context';
import { ScrollReveal } from '@/shared/components';

const MODE_ROWS = [
  {
    key: 'r1',
    titleKey: 'landing.modes.r1_title',
    descKey: 'landing.modes.r1_desc',
    metricKey: 'landing.modes.r1_metric',
  },
  {
    key: 'r2',
    titleKey: 'landing.modes.r2_title',
    descKey: 'landing.modes.r2_desc',
    metricKey: 'landing.modes.r2_metric',
  },
  {
    key: 'r3',
    titleKey: 'landing.modes.r3_title',
    descKey: 'landing.modes.r3_desc',
    metricKey: 'landing.modes.r3_metric',
  },
] as const;

export function ModesOverviewSection() {
  const { t } = useI18n();

  return (
    <section
      id="modes"
      className="scroll-mt-20 border-b border-slate-200/60 py-14 sm:py-20 dark:border-slate-800/60"
    >
      <div className="app-container space-y-12">
        <ScrollReveal>
          <div className="max-w-3xl space-y-3">
            <p className="font-mono text-xs font-bold tracking-widest text-primary">/ 03</p>
            <h2 className="text-3xl leading-tight font-black tracking-tight sm:text-4xl lg:text-5xl">
              <span className="text-slate-900 dark:text-white">
                {t('landing.modes.title_solid')}
              </span>{' '}
              <span className="text-slate-400 dark:text-slate-500">
                {t('landing.modes.title_muted')}
              </span>
            </h2>
            <p className="text-base leading-relaxed text-slate-600 dark:text-slate-300">
              {t('landing.modes.subtitle')}
            </p>
          </div>
        </ScrollReveal>

        <ScrollReveal delayMs={80}>
          <div className="divide-y divide-slate-200/70 border-y border-slate-200/70 dark:divide-slate-800/80 dark:border-slate-800/80">
            <div className="hidden grid-cols-12 gap-4 py-3 font-mono text-[11px] font-bold tracking-widest text-slate-400 uppercase md:grid">
              <div className="col-span-4">{t('landing.modes.col_category')}</div>
              <div className="col-span-6">{t('landing.modes.col_detail')}</div>
              <div className="col-span-2 text-right">{t('landing.modes.col_count')}</div>
            </div>
            {MODE_ROWS.map((row) => (
              <div
                key={row.key}
                className="grid items-center gap-3 py-6 md:grid-cols-12 md:gap-4 md:py-8"
              >
                <h3 className="text-xl font-black text-slate-900 md:col-span-4 dark:text-white">
                  {t(row.titleKey)}
                </h3>
                <p className="text-sm leading-relaxed text-slate-600 md:col-span-6 sm:text-base dark:text-slate-300">
                  {t(row.descKey)}
                </p>
                <div className="md:col-span-2 md:text-right">
                  <span className="bg-gradient-to-r from-primary to-secondary bg-clip-text font-mono text-4xl font-black text-transparent sm:text-5xl">
                    {t(row.metricKey)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
}
