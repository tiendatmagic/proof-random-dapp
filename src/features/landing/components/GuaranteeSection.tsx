import { ArrowRight } from 'lucide-react';
import { useI18n } from '@/core/contexts/i18n.context';
import { ScrollReveal } from '@/shared/components';

interface GuaranteeSectionProps {
  onNavigate: (path: string) => void;
}

export function GuaranteeSection({ onNavigate }: GuaranteeSectionProps) {
  const { t } = useI18n();

  return (
    <section
      id="promise"
      className="scroll-mt-20 border-b border-slate-200/60 py-14 sm:py-20 dark:border-slate-800/60"
    >
      <div className="app-container">
        <ScrollReveal>
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-9">
              <p className="font-mono text-xs font-bold tracking-widest text-primary">/ 04</p>
              <p className="font-mono text-[11px] font-bold tracking-widest text-slate-500 uppercase dark:text-slate-400">
                {t('landing.guarantee.eyebrow')}
              </p>

              <h2 className="text-2xl leading-[1.12] font-black tracking-tight text-slate-900 sm:text-4xl lg:text-5xl dark:text-white">
                <span className="block">
                  {t('landing.guarantee.title_prefix')}{' '}
                  <span className="bg-gradient-to-r from-primary to-secondary bg-clip-text italic text-transparent">
                    {t('landing.guarantee.title_accent_1')}
                  </span>{' '}
                  {t('landing.guarantee.title_mid_1')}
                </span>
                <span className="mt-1 block">
                  {t('landing.guarantee.title_prefix_2')}{' '}
                  <span className="bg-gradient-to-r from-primary to-secondary bg-clip-text italic text-transparent">
                    {t('landing.guarantee.title_accent_2')}
                  </span>{' '}
                  {t('landing.guarantee.title_mid_2')}
                </span>
              </h2>

              <p className="max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg dark:text-slate-300">
                {t('landing.guarantee.subtitle')}
              </p>

              <p className="max-w-3xl font-mono text-[11px] leading-relaxed font-semibold tracking-wider text-slate-500 uppercase dark:text-slate-400">
                {t('landing.guarantee.impossible')}
              </p>

              <div>
                <button
                  type="button"
                  onClick={() => onNavigate('/verify')}
                  className="inline-flex cursor-pointer items-center gap-2 border-b border-primary pb-1 font-mono text-xs font-bold tracking-wider text-primary uppercase select-none transition-[transform,opacity] duration-150 hover:opacity-80"
                >
                  {t('landing.guarantee.cta')}
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <div className="flex justify-start lg:col-span-3 lg:justify-end">
              <div className="inline-flex -rotate-6 flex-col items-center justify-center rounded-xl border-2 border-dashed border-primary/50 px-6 py-4 font-mono text-primary select-none">
                <span className="text-[11px] font-bold tracking-[0.28em]">
                  {t('landing.guarantee.stamp_top')}
                </span>
                <span className="mt-1 text-xl font-black tracking-[0.14em]">
                  {t('landing.guarantee.stamp_bottom')}
                </span>
              </div>
            </div>
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
}
