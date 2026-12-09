import type { ReactNode } from 'react';
import {
  LayoutDashboard,
  MapPin,
  Camera,
  Droplets,
  History,
  LogOut,
} from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { BrandLogo } from './BrandLogo';
import { LanguageToggle } from './LanguageToggle';
import type { NavTab } from '../types';

interface LayoutProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  onSignOut: () => void;
  userEmail?: string | null;
  children: ReactNode;
}

const NAV_ITEMS: { id: NavTab; icon: typeof LayoutDashboard }[] = [
  { id: 'dashboard', icon: LayoutDashboard },
  { id: 'farm', icon: MapPin },
  { id: 'check', icon: Camera },
  { id: 'irrigation', icon: Droplets },
  { id: 'history', icon: History },
];

export function Layout({
  activeTab,
  onSelectTab,
  onSignOut,
  userEmail,
  children,
}: LayoutProps) {
  const { t } = useLanguage();

  return (
    <div className="min-h-screen bg-[#F6F2E9] text-[#1A291E] flex flex-col">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 h-[56px] md:h-16 bg-[#FBF9F4]/95 backdrop-blur-md border-b border-[#E3D9C4]">
        <div className="max-w-6xl mx-auto h-full px-3 sm:px-6 flex items-center justify-between gap-2 sm:gap-4 md:gap-6">
          {/* Zone 1: Logo Mark + Brand Title */}
          <button
            type="button"
            onClick={() => onSelectTab('dashboard')}
            className="flex items-center gap-2 shrink-0 min-h-[40px] rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F6B43] cursor-pointer"
          >
            <BrandLogo size="sm" />
            <span className="font-display text-base min-[360px]:text-lg md:text-xl font-bold tracking-tight text-[#175233] whitespace-nowrap">
              {t.brandName}
            </span>
          </button>

          {/* Zone 2: Desktop Nav Links */}
          <nav aria-label={t.nav.primaryNavAria} className="hidden md:flex items-center gap-6">
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  className={`py-2 text-sm font-medium whitespace-nowrap shrink-0 transition-colors border-b-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F6B43] cursor-pointer ${
                    isActive
                      ? 'text-[#175233] border-[#1F6B43]'
                      : 'text-[#556357] border-transparent hover:text-[#1A291E]'
                  }`}
                >
                  {t.nav[item.id]}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Language Toggle + Sign Out */}
          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
            <LanguageToggle />
            <button
              type="button"
              onClick={onSignOut}
              aria-label={userEmail ? t.nav.signOutAriaWithEmail(userEmail) : t.nav.signOut}
              className="min-h-[40px] min-w-[40px] px-2.5 sm:px-3.5 py-2 rounded-xl border border-[#D8CCB4] bg-[#F6F2E9] hover:bg-[#EAE1CE] active:scale-[0.98] text-[#1A291E] text-xs sm:text-sm font-medium flex items-center justify-center gap-1.5 sm:gap-2 whitespace-nowrap shrink-0 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F6B43] cursor-pointer"
            >
              <LogOut className="w-4 h-4 text-[#1F6B43] shrink-0" />
              <span className="hidden sm:inline">{t.nav.signOut}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-3.5 sm:px-6 pt-5 pb-24 md:pb-8 flex flex-col">
        <div key={activeTab} className="flex-1 animate-page-enter">
          {children}
        </div>

        <footer className="mt-10 pt-5 border-t border-[#E3D9C4] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#5A675C]">
          <div className="flex items-center gap-2 font-medium text-[#175233]">
            <BrandLogo size="sm" className="w-5 h-5" />
            <span>{t.brandName}</span>
            <span className="text-[#9A917D]">·</span>
            <span className="text-[#5A675C] font-normal">{t.locationTag}</span>
          </div>
          <p className="leading-relaxed">{t.nav.footerDisclaimer}</p>
        </footer>
      </main>

      {/* Mobile Fixed Bottom Navigation Bar (5 Tabs) */}
      <nav
        aria-label={t.nav.mobileNavAria}
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-[#FBF9F4]/95 backdrop-blur-md border-t border-[#DFD5C0]"
      >
        <div className="grid grid-cols-5 h-full max-w-lg mx-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 px-0.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#1F6B43] cursor-pointer ${
                  isActive
                    ? 'text-[#1F6B43] font-semibold'
                    : 'text-[#626E62] hover:text-[#1A291E]'
                }`}
              >
                <Icon className="w-5 h-5 shrink-0" strokeWidth={isActive ? 2.4 : 1.9} />
                <span className="text-[10.5px] sm:text-[11px] leading-tight whitespace-nowrap truncate max-w-full">
                  {t.nav[item.id]}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
