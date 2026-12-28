import { useI18n } from '@/core/contexts/i18n.context';
import { ScrollReveal } from '@/shared/components';

const STEP_KEYS = [
  { num: '01', titleKey: 'landing.how_it_works.steps.s1_title', descKey: 'landing.how_it_works.steps.s1_desc' },
  { num: '02', titleKey: 'landing.how_it_works.steps.s2_title', descKey: 'landing.how_it_works.steps.s2_desc' },
  { num: '03', titleKey: 'landing.how_it_works.steps.s3_title', descKey: 'landing.how_it_works.steps.s3_desc' },
  { num: '04', titleKey: 'landing.how_it_works.steps.s4_title', descKey: 'landing.how_it_works.steps.s4_desc' },
  { num: '05', titleKey: 'landing.how_it_works.steps.s5_title', descKey: 'landing.how_it_works.steps.s5_desc' },
] as const;

export function HowItWorksSection() {
  const { t } = useI18n();

  return (
    <section
      id="how-it-works"
      className="scroll-mt-20 border-b border-slate-200/60 py-14 sm:py-20 dark:border-slate-800/60"
    >
      <div className="app-container space-y-12">
        <ScrollReveal>
          <div className="space-y-3">
            <p className="font-mono text-xs font-bold tracking-widest text-primary">/ 02</p>
            <h2 className="text-3xl leading-tight font-black tracking-tight sm:text-4xl lg:text-5xl">
              <span className="text-slate-900 dark:text-white">
                {t('landing.how_it_works.title_solid')}
              </span>{' '}
              <span className="text-slate-400 dark:text-slate-500">
                {t('landing.how_it_works.title_muted')}
              </span>
            </h2>
          </div>
        </ScrollReveal>

        <ScrollReveal delayMs={80}>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {STEP_KEYS.map((step) => (
              <div
                key={step.num}
                className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200/70 bg-white/80 p-5 dark:border-slate-800/80 dark:bg-slate-900/50"
              >
                <span className="landing-outline-text font-mono text-3xl font-black tracking-tight sm:text-4xl">
                  {step.num}
                </span>
                <div className="space-y-1.5">
                  <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                    {t(step.titleKey)}
                  </h3>
                  <p className="text-xs leading-relaxed text-slate-600 sm:text-sm dark:text-slate-400">
                    {t(step.descKey)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </ScrollReveal>

        <p className="text-sm text-slate-600 dark:text-slate-400">
          {t('landing.how_it_works.footnote_prefix')}{' '}
          <strong className="font-bold text-slate-900 dark:text-white">
            {t('landing.how_it_works.footnote_bold')}
          </strong>{' '}
          {t('landing.how_it_works.footnote_suffix')}
        </p>
      </div>
    </section>
  );
}
