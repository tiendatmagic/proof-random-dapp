import { useState, type FormEvent } from 'react';
import { ArrowRight, ShieldCheck } from 'lucide-react';
import { useI18n } from '@/core/contexts/i18n.context';
import { Button, Input, ScrollReveal } from '@/shared/components';

interface QuickVerifyCtaSectionProps {
  onNavigate: (path: string) => void;
}

export function QuickVerifyCtaSection({ onNavigate }: QuickVerifyCtaSectionProps) {
  const { t } = useI18n();
  const [query, setQuery] = useState('');

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const cleaned = query.trim();
    if (cleaned) {
      onNavigate(`/verify?q=${encodeURIComponent(cleaned)}`);
    } else {
      onNavigate('/verify');
    }
  }

  return (
    <section id="verify-cta" className="scroll-mt-20 py-14 sm:py-20">
      <div className="app-container max-w-2xl text-center">
        <ScrollReveal>
          <div className="space-y-6">
            <h2 className="text-3xl leading-tight font-black tracking-tight text-slate-900 sm:text-5xl dark:text-white">
              {t('landing.quick_verify.title')}
            </h2>
            <p className="mx-auto max-w-xl text-base leading-relaxed text-slate-600 dark:text-slate-300">
              {t('landing.quick_verify.subtitle')}
            </p>

            <form
              onSubmit={handleSubmit}
              className="mx-auto flex max-w-xl flex-col gap-3 sm:flex-row sm:items-stretch"
            >
              <div className="min-w-0 flex-1">
                <Input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={t('landing.quick_verify.placeholder')}
                  prefixIcon={<ShieldCheck className="h-4 w-4 text-primary" />}
                  aria-label={t('landing.quick_verify.placeholder')}
                />
              </div>
              <Button
                type="submit"
                variant="primary"
                className="shrink-0 justify-center whitespace-nowrap"
              >
                {t('landing.quick_verify.submit')}
                <ArrowRight className="h-4 w-4" />
              </Button>
            </form>

            <div className="pt-2">
              <button
                type="button"
                onClick={() => onNavigate('/app')}
                className="inline-flex cursor-pointer items-center gap-1.5 border-b border-slate-400 pb-0.5 text-sm font-bold text-slate-700 select-none hover:border-primary hover:text-primary dark:border-slate-600 dark:text-slate-300"
              >
                {t('landing.quick_verify.secondary_cta')}
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <p className="font-mono text-[10px] font-bold tracking-widest text-slate-400 uppercase dark:text-slate-500">
              {t('landing.quick_verify.note')}
            </p>
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
}
