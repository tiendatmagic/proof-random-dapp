import { useState } from 'react';
import { ArrowRight, Menu } from 'lucide-react';
import { APP_CONFIG } from '@/core/config/app.config';
import { useI18n } from '@/core/contexts/i18n.context';
import {
  Button,
  Drawer,
  LanguageSelector,
  ThemeSwitcher,
} from '@/shared/components';

interface LandingHeaderProps {
  onNavigate: (path: string) => void;
}

const NAV_ANCHORS = [
  { id: 'hero', labelKey: 'landing.nav.home' },
  { id: 'the-draw', labelKey: 'landing.nav.the_draw' },
  { id: 'how-it-works', labelKey: 'landing.nav.how_it_works' },
  { id: 'modes', labelKey: 'landing.nav.modes' },
  { id: 'faq', labelKey: 'landing.nav.faq' },
] as const;

export function LandingHeader({ onNavigate }: LandingHeaderProps) {
  const { t } = useI18n();
  const [drawerOpen, setDrawerOpen] = useState(false);

  function scrollToSection(sectionId: string) {
    setDrawerOpen(false);
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  return (
    <header className="sticky top-0 z-40 h-16 w-full border-b border-slate-200/50 sm:h-20 dark:border-slate-800/60">
      <div
        aria-hidden="true"
        className="glass-header pointer-events-none absolute inset-0"
      />

      <div className="app-container relative z-10 flex h-full min-w-0 items-center justify-between gap-3">
        <a
          href="#hero"
          onClick={(e) => {
            e.preventDefault();
            scrollToSection('hero');
          }}
          className="flex shrink-0 cursor-pointer items-center gap-2.5 select-none"
        >
          <img
            src={APP_CONFIG.logoPath}
            alt={`${APP_CONFIG.name} logo`}
            className="h-9 w-9 shrink-0 rounded-xl object-contain sm:h-10 sm:w-10"
          />
          <div className="flex flex-col">
            <span className="text-base leading-none font-black tracking-tight sm:text-lg">
              <span className="text-primary">Proof</span>
              <span className="text-secondary">Random</span>
            </span>
            <span className="mt-1 hidden font-mono text-[10px] leading-none font-semibold tracking-widest text-slate-400 uppercase sm:block dark:text-slate-500">
              PROVABLY FAIR
            </span>
          </div>
        </a>

        <nav
          aria-label={t('common.menu')}
          className="hidden items-center gap-1 lg:flex"
        >
          {NAV_ANCHORS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => scrollToSection(item.id)}
              className="cursor-pointer rounded-xl px-3.5 py-2 text-sm font-semibold whitespace-nowrap text-slate-600 select-none transition-[background-color,transform] duration-150 hover:bg-slate-200/60 hover:text-slate-900 active:scale-95 dark:text-slate-300 dark:hover:bg-slate-800/70 dark:hover:text-white"
            >
              {t(item.labelKey)}
            </button>
          ))}
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          <div className="hidden sm:block">
            <ThemeSwitcher />
          </div>
          <LanguageSelector />
          <Button
            variant="primary"
            className="hidden h-10 shrink-0 whitespace-nowrap px-4 text-sm sm:inline-flex"
            onClick={() => onNavigate('/app')}
          >
            {t('landing.nav.launch_app')}
            <ArrowRight className="h-4 w-4" />
          </Button>
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label={t('nav.open_menu')}
            className="relative flex h-8 w-8 shrink-0 cursor-pointer touch-manipulation items-center justify-center rounded-xl border border-slate-200/60 bg-slate-100/80 text-slate-700 select-none transition-[transform,background-color] duration-150 after:absolute after:-inset-1.5 after:content-[''] hover:bg-slate-200/80 active:scale-95 min-[380px]:h-9 min-[380px]:w-9 sm:h-10 sm:w-10 lg:hidden dark:border-slate-800/60 dark:bg-slate-900/80 dark:text-slate-200 dark:hover:bg-slate-800/80"
          >
            <Menu className="h-4 w-4 min-[380px]:h-5 min-[380px]:w-5" strokeWidth={2} />
          </button>
        </div>
      </div>

      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        position="right"
        size="sm"
        title={APP_CONFIG.name}
      >
        <div className="flex flex-col gap-2 py-2">
          {NAV_ANCHORS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => scrollToSection(item.id)}
              className="w-full cursor-pointer rounded-xl px-4 py-3 text-left text-sm font-bold text-slate-700 select-none transition-[background-color] duration-150 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              {t(item.labelKey)}
            </button>
          ))}
          <div className="my-3 h-px bg-slate-200/60 dark:bg-slate-800/60" />
          <div className="flex items-center justify-between px-4 py-2">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              {t('sidebar.theme_label')}
            </span>
            <ThemeSwitcher />
          </div>
          <Button
            variant="primary"
            className="mt-2 w-full justify-center whitespace-nowrap"
            onClick={() => {
              setDrawerOpen(false);
              onNavigate('/app');
            }}
          >
            {t('landing.nav.launch_app')}
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </Drawer>
    </header>
  );
}
