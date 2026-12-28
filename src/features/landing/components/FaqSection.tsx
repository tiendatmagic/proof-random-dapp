import { useI18n } from '@/core/contexts/i18n.context';
import { Accordion, AccordionItem, ScrollReveal } from '@/shared/components';

const FAQ_KEYS = [
  { id: 'faq-1', q: 'landing.faq.q1', a: 'landing.faq.a1' },
  { id: 'faq-2', q: 'landing.faq.q2', a: 'landing.faq.a2' },
  { id: 'faq-3', q: 'landing.faq.q3', a: 'landing.faq.a3' },
  { id: 'faq-4', q: 'landing.faq.q4', a: 'landing.faq.a4' },
  { id: 'faq-5', q: 'landing.faq.q5', a: 'landing.faq.a5' },
] as const;

export function FaqSection() {
  const { t } = useI18n();

  return (
    <section
      id="faq"
      className="scroll-mt-20 border-b border-slate-200/60 py-14 sm:py-20 dark:border-slate-800/60"
    >
      <div className="app-container max-w-4xl space-y-10">
        <ScrollReveal>
          <div className="space-y-3 text-center">
            <p className="font-mono text-xs font-bold tracking-widest text-primary">/ 05</p>
            <h2 className="text-3xl leading-tight font-black tracking-tight sm:text-4xl">
              <span className="text-slate-900 dark:text-white">
                {t('landing.faq.title_solid')}
              </span>{' '}
              <span className="text-slate-400 dark:text-slate-500">
                {t('landing.faq.title_muted')}
              </span>
            </h2>
          </div>
        </ScrollReveal>

        <ScrollReveal delayMs={80}>
          <Accordion defaultExpanded={['faq-1']}>
            {FAQ_KEYS.map((item) => (
              <AccordionItem key={item.id} id={item.id} title={t(item.q)}>
                {t(item.a)}
              </AccordionItem>
            ))}
          </Accordion>
        </ScrollReveal>
      </div>
    </section>
  );
}
