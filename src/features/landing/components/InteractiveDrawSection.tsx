import { useMemo, useState } from 'react';
import { ArrowRight, ArrowUpRight, Play, ShieldCheck, Inbox } from 'lucide-react';
import {
  calculateResultClientSide,
  getDrawTypeBadgeClass,
  getDrawTypeName,
  shortHash,
  type DrawSessionDetails,
} from '@/core/contracts';
import { useI18n } from '@/core/contexts/i18n.context';
import { getExplorerTxUrl } from '@/core/utils/blockchain.utils';
import { GameShowcase } from '@/features/detail/components/game-showcase/GameShowcase';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ScrollReveal,
  SkeletonLoader,
  Table,
  type TableColumn,
} from '@/shared/components';

interface InteractiveDrawSectionProps {
  recentDraws: DrawSessionDetails[];
  chainId: number;
  loading: boolean;
  onNavigate: (path: string) => void;
}

export function InteractiveDrawSection({
  recentDraws,
  chainId,
  loading,
  onNavigate,
}: InteractiveDrawSectionProps) {
  const { t, lang } = useI18n();
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const replayable = useMemo(
    () => recentDraws.filter((d) => d.fulfilled && d.randomWord && d.randomWord !== '0'),
    [recentDraws],
  );

  const selected = useMemo(
    () => replayable.find((d) => d.requestId === selectedId) ?? replayable[0] ?? null,
    [replayable, selectedId],
  );

  const clientResult = useMemo(() => {
    if (!selected) return null;
    return calculateResultClientSide(
      selected.drawType,
      selected.param1,
      selected.param2,
      selected.randomWord,
      selected.participants,
      lang,
    );
  }, [selected, lang]);

  const txUrl = selected?.txHash ? getExplorerTxUrl(chainId, selected.txHash) : '';

  const columns: TableColumn<DrawSessionDetails>[] = useMemo(
    () => [
      {
        key: 'eventName',
        label: t('landing.draw.col_session'),
        render: (_value, row) => (
          <div className="min-w-0 max-w-[200px]">
            <p className="truncate font-bold text-slate-900 dark:text-white">
              {row.eventName || shortHash(row.requestId, 8, 6)}
            </p>
            <p className="truncate font-mono text-[11px] text-slate-400">
              {shortHash(row.requestId, 8, 4)}
            </p>
          </div>
        ),
      },
      {
        key: 'drawType',
        label: t('landing.draw.col_mode'),
        render: (_value, row) => (
          <span
            className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-bold whitespace-nowrap ${getDrawTypeBadgeClass(
              row.drawType,
              row.skin,
            )}`}
          >
            {getDrawTypeName(row.drawType, row.skin, row.result, lang)}
          </span>
        ),
      },
      {
        key: 'result',
        label: t('landing.draw.col_result'),
        render: (_value, row) => (
          <span className="inline-block max-w-[140px] truncate font-mono text-xs font-bold text-primary">
            {row.result || '—'}
          </span>
        ),
      },
      {
        key: 'fulfilled',
        label: t('landing.draw.col_status'),
        render: (_value, row) =>
          row.fulfilled ? (
            <Badge variant="success" size="sm">
              {t('landing.draw.status_fulfilled')}
            </Badge>
          ) : (
            <Badge variant="warning" size="sm">
              {t('landing.draw.status_pending')}
            </Badge>
          ),
      },
      {
        key: 'requestId',
        label: t('landing.draw.col_actions'),
        align: 'right',
        render: (_value, row) => (
          <div className="flex items-center justify-end gap-2">
            {row.fulfilled && (
              <Button
                size="sm"
                variant="secondary"
                className="whitespace-nowrap"
                onClick={() => {
                  setSelectedId(row.requestId);
                  document
                    .getElementById('the-draw')
                    ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }}
              >
                <Play className="h-3.5 w-3.5" />
                {t('landing.draw.action_replay')}
              </Button>
            )}
            <Button
              size="sm"
              variant="ghost"
              className="whitespace-nowrap"
              onClick={() => onNavigate(`/verify?q=${encodeURIComponent(row.requestId)}`)}
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              {t('landing.draw.action_verify')}
            </Button>
          </div>
        ),
      },
    ],
    [onNavigate, t, lang],
  );

  return (
    <section
      id="the-draw"
      className="scroll-mt-20 border-b border-slate-200/60 py-14 sm:py-20 dark:border-slate-800/60"
    >
      <div className="app-container space-y-12">
        <ScrollReveal>
          <div className="max-w-3xl space-y-3">
            <p className="font-mono text-xs font-bold tracking-widest text-primary">/ 01</p>
            <h2 className="text-2xl leading-tight font-black tracking-tight sm:text-4xl lg:text-5xl">
              <span className="text-slate-900 dark:text-white">
                {t('landing.draw.title_solid')}
              </span>{' '}
              <span className="text-slate-400 dark:text-slate-500">
                {t('landing.draw.title_muted')}
              </span>
            </h2>
            <p className="text-sm leading-relaxed text-slate-600 sm:text-base dark:text-slate-300">
              {t('landing.draw.subtitle')}
            </p>
          </div>
        </ScrollReveal>

        <ScrollReveal delayMs={80}>
          <Card className="overflow-hidden p-0">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/60 px-5 py-4 sm:px-6 dark:border-slate-800/80">
              <div className="flex min-w-0 items-center gap-2 font-mono text-[10px] font-bold tracking-wider text-slate-600 uppercase sm:text-[11px] dark:text-slate-300">
                <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-500" />
                <span className="truncate">
                  {t('landing.draw.unit_label')}
                  {selected ? ` · ${shortHash(selected.requestId, 6, 4)}` : ''}
                </span>
              </div>
              <Badge variant="success" size="sm">
                {t('landing.draw.unit_badge')}
              </Badge>
            </div>

            <div className="p-5 sm:p-6">
              {loading ? (
                <SkeletonLoader type="card-grid" />
              ) : selected && clientResult ? (
                <div className="space-y-5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-bold whitespace-nowrap ${getDrawTypeBadgeClass(
                        selected.drawType,
                        selected.skin,
                      )}`}
                    >
                      {getDrawTypeName(selected.drawType, selected.skin, selected.result, lang)}
                    </span>
                    <span className="min-w-0 truncate text-sm font-black text-slate-900 dark:text-white">
                      {selected.eventName}
                    </span>
                  </div>

                  <div className="flex min-h-[340px] w-full items-center justify-center overflow-x-auto rounded-xl border border-slate-200/70 bg-slate-50/70 px-3 py-6 dark:border-slate-800 dark:bg-slate-950/50">
                    <GameShowcase
                      key={selected.requestId}
                      skinType={selected.skin}
                      sessionDetails={selected}
                      clientResult={clientResult}
                    />
                  </div>
                </div>
              ) : (
                <EmptyState
                  icon={<Inbox className="h-6 w-6" />}
                  title={t('landing.draw.empty_title')}
                  description={t('landing.draw.empty_desc')}
                />
              )}
            </div>

            <div className="flex flex-col items-start justify-between gap-4 border-t border-slate-200/60 bg-slate-50/70 px-5 py-4 sm:flex-row sm:items-center sm:px-6 dark:border-slate-800/80 dark:bg-slate-950/40">
              <div className="flex flex-wrap items-center gap-2">
                {selected && (
                  <>
                    <Button
                      size="sm"
                      variant="primary"
                      className="shrink-0 whitespace-nowrap"
                      onClick={() =>
                        onNavigate(`/verify?q=${encodeURIComponent(selected.requestId)}`)
                      }
                    >
                      <ShieldCheck className="h-3.5 w-3.5" />
                      {t('landing.draw.action_verify')}
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      className="shrink-0 whitespace-nowrap"
                      onClick={() =>
                        onNavigate(`/detail/${encodeURIComponent(selected.requestId)}`)
                      }
                    >
                      {t('landing.draw.action_detail')}
                    </Button>
                    {txUrl && (
                      <a
                        href={txUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 px-2 text-sm font-bold whitespace-nowrap text-primary hover:underline"
                      >
                        {t('landing.draw.action_explorer')}
                        <ArrowUpRight className="h-4 w-4" />
                      </a>
                    )}
                  </>
                )}
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t('landing.draw.disclaimer')}
              </p>
            </div>
          </Card>
        </ScrollReveal>

        <ScrollReveal delayMs={110}>
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="font-mono text-xs font-bold tracking-widest text-slate-500 uppercase dark:text-slate-400">
                {t('landing.draw.latest_title')}
              </h3>
              <button
                type="button"
                onClick={() => onNavigate('/history')}
                className="inline-flex cursor-pointer items-center gap-1.5 text-sm font-bold text-primary select-none hover:underline"
              >
                {t('landing.draw.view_all')}
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>

            {loading ? (
              <SkeletonLoader type="table" />
            ) : (
              <div className="overflow-x-auto">
                <Table
                  columns={columns}
                  data={recentDraws.slice(0, 5)}
                  rowKey={(row) => row.requestId}
                />
              </div>
            )}
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
}
