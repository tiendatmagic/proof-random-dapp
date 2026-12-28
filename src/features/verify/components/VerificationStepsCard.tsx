import { Hash, ShieldCheck } from 'lucide-react';
import type { VerificationStepsResult } from '@/core/contracts';
import { useI18n } from '@/core/contexts/i18n.context';
import { Card, CopyToClipboard } from '@/shared/components';

export interface VerificationStepsCardProps {
  steps: VerificationStepsResult;
  title?: string;
}

export function VerificationStepsCard({
  steps,
  title,
}: VerificationStepsCardProps) {
  const { lang } = useI18n();
  const isEn = lang === 'en';
  const tr = (vi: string, en: string) => (isEn ? en : vi);
  const resolvedTitle = title ?? tr('Chi tiết thuật toán & bằng chứng mật mã', 'Algorithm details & cryptographic proof');

  const hasDirect = !steps.isHashChain && steps.directModResult !== null;
  const hasChain = steps.isHashChain && steps.hashSteps.length > 0;

  if (!hasDirect && !hasChain) {
    return null;
  }

  return (
    <Card className="space-y-4">
      <div className="flex items-center gap-2.5">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
          {hasChain ? (
            <Hash className="h-4.5 w-4.5" strokeWidth={2.2} />
          ) : (
            <ShieldCheck className="h-4.5 w-4.5" strokeWidth={2.2} />
          )}
        </div>
        <div>
          <h3 className="text-sm font-extrabold text-slate-800 dark:text-white">{resolvedTitle}</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {hasChain
              ? tr(
                  `Chuỗi băm keccak256 gồm ${steps.hashSteps.length} bước xác minh độc lập.`,
                  `Independent keccak256 hash chain with ${steps.hashSteps.length} verification steps.`,
                )
              : tr(
                  'Phép chia lấy dư (modulo) trực tiếp từ randomWord của Chainlink VRF.',
                  'Direct modulo calculation from the Chainlink VRF randomWord.',
                )}
          </p>
        </div>
      </div>

      {hasDirect && steps.directModResult && (
        <div className="space-y-3 rounded-xl border border-slate-200/60 bg-slate-50/80 p-4 dark:border-slate-800/60 dark:bg-slate-950/40">
          <div className="text-xs font-extrabold text-primary">{steps.directModResult.label}</div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div className="space-y-1">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                {tr('Công thức', 'Formula')}
              </div>
              <code className="block break-all rounded-lg border border-slate-200/60 bg-white px-3 py-2 font-mono text-xs text-slate-700 dark:border-slate-800/60 dark:bg-slate-900 dark:text-slate-200">
                {steps.directModResult.formula}
              </code>
            </div>
            <div className="space-y-1">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                {tr('Phép tính', 'Calculation')}
              </div>
              <code className="block break-all rounded-lg border border-slate-200/60 bg-white px-3 py-2 font-mono text-xs text-slate-700 dark:border-slate-800/60 dark:bg-slate-900 dark:text-slate-200">
                {steps.directModResult.modulo}
              </code>
            </div>
          </div>
          <div className="rounded-lg bg-emerald-500/10 px-3 py-2 text-xs font-bold text-emerald-700 dark:text-emerald-400">
            {steps.directModResult.result}
          </div>
        </div>
      )}

      {hasChain && (
        <div className="space-y-3">
          {steps.hashSteps.map((step) => (
            <div
              key={step.stepIndex}
              className="space-y-2.5 rounded-xl border border-slate-200/60 bg-slate-50/70 p-4 dark:border-slate-800/60 dark:bg-slate-950/40"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-extrabold text-slate-800 dark:text-white">
                  {step.label}
                </span>
                <span className="rounded-lg bg-primary/10 px-2.5 py-0.5 text-[11px] font-bold text-primary">
                  #{step.stepIndex}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <div className="flex items-center justify-between gap-2 rounded-lg border border-slate-200/60 bg-white px-3 py-1.5 dark:border-slate-800/60 dark:bg-slate-900">
                  <div className="min-w-0">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Input Seed
                    </div>
                    <code className="block truncate font-mono text-xs text-slate-700 dark:text-slate-300">
                      {step.inputSeed}
                    </code>
                  </div>
                  <CopyToClipboard text={step.inputSeedFull} size="sm" />
                </div>

                <div className="flex items-center justify-between gap-2 rounded-lg border border-slate-200/60 bg-white px-3 py-1.5 dark:border-slate-800/60 dark:bg-slate-900">
                  <div className="min-w-0">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Hash Output
                    </div>
                    <code className="block truncate font-mono text-xs text-slate-700 dark:text-slate-300">
                      {step.hashOutput}
                    </code>
                  </div>
                  <CopyToClipboard text={step.hashOutputFull} size="sm" />
                </div>
              </div>

              <div className="rounded-lg bg-emerald-500/10 px-3 py-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-400">
                {String(step.valueChosen)}
              </div>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}
