import { LogIn, ShieldCheck, Droplets, ScanSearch } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { BrandLogo } from './BrandLogo';
import { LanguageToggle } from './LanguageToggle';

interface LoginScreenProps {
  onSignIn: () => void;
  signingIn: boolean;
  errorMessage: string | null;
}

export function LoginScreen({ onSignIn, signingIn, errorMessage }: LoginScreenProps) {
  const { t } = useLanguage();

  return (
    <div className="min-h-screen bg-[#F6F2E9] text-[#1A291E] flex flex-col justify-between px-4 py-6 sm:px-6 sm:py-8">
      <header className="max-w-5xl w-full mx-auto flex items-center justify-between gap-2 sm:gap-3">
        <div className="flex items-center gap-2.5 shrink-0">
          <BrandLogo size="md" />
          <span className="font-display text-lg sm:text-xl font-bold tracking-tight text-[#175233]">
            {t.brandName}
          </span>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <span className="hidden sm:inline text-sm text-[#5C6658]">{t.locationTag}</span>
          <LanguageToggle />
        </div>
      </header>

      <main className="max-w-5xl w-full mx-auto my-auto py-6 sm:py-8 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center animate-page-enter">
        <section className="lg:col-span-7 space-y-4 sm:space-y-5">
          <p className="text-xs sm:text-sm font-medium text-[#1F6B43]">{t.login.eyebrow}</p>
          <h1 className="font-display text-[28px] sm:text-5xl font-bold tracking-tight text-[#152419] leading-[1.18] text-balance">
            {t.login.heroTitle}
          </h1>
          <p className="text-sm sm:text-base text-[#465449] leading-relaxed max-w-xl">
            {t.login.heroBody}
          </p>

          <div className="hidden lg:grid grid-cols-2 gap-4 pt-2 max-w-xl">
            <div className="bg-[#FBF9F4] rounded-2xl border border-[#E2D8C3] p-4 shadow-sm flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#1F6B43]/10 text-[#1F6B43] flex items-center justify-center shrink-0">
                <ScanSearch className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-display font-semibold text-sm text-[#1A291E]">
                  {t.login.feature1Title}
                </h2>
                <p className="text-xs text-[#5A675C] mt-1 leading-relaxed">
                  {t.login.feature1Body}
                </p>
              </div>
            </div>

            <div className="bg-[#FBF9F4] rounded-2xl border border-[#E2D8C3] p-4 shadow-sm flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#C28D38]/15 text-[#8A5F1B] flex items-center justify-center shrink-0">
                <Droplets className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-display font-semibold text-sm text-[#1A291E]">
                  {t.login.feature2Title}
                </h2>
                <p className="text-xs text-[#5A675C] mt-1 leading-relaxed">
                  {t.login.feature2Body}
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="lg:col-span-5">
          <div className="bg-[#FBF9F4] rounded-3xl border border-[#DFD5C0] p-5 sm:p-8 shadow-sm space-y-5 sm:space-y-6">
            <div className="w-12 h-12 rounded-2xl bg-[#1F6B43] text-white flex items-center justify-center shadow-sm">
              <ShieldCheck className="w-6 h-6" />
            </div>

            <div className="space-y-2">
              <h2 className="font-display text-xl sm:text-2xl font-bold text-[#152419]">
                {t.login.cardTitle}
              </h2>
              <p className="text-sm text-[#566358] leading-relaxed">{t.login.cardBody}</p>
            </div>

            {errorMessage && (
              <div
                role="alert"
                className="rounded-2xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-800"
              >
                {errorMessage}
              </div>
            )}

            <button
              type="button"
              onClick={onSignIn}
              disabled={signingIn}
              className="w-full min-h-[52px] px-5 py-3.5 rounded-2xl bg-[#1F6B43] hover:bg-[#175233] active:scale-[0.99] disabled:opacity-60 text-white font-semibold text-base flex items-center justify-center gap-3 shadow-sm transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F6B43] focus-visible:ring-offset-2 cursor-pointer"
            >
              <LogIn className="w-5 h-5 shrink-0" />
              <span>{signingIn ? t.login.signingInButton : t.login.signInButton}</span>
            </button>

            <p className="text-xs text-[#5E6B60] leading-relaxed">{t.login.privacyNote}</p>
          </div>
        </section>
      </main>

      <footer className="max-w-5xl w-full mx-auto pt-4 border-t border-[#E3D9C4] flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 text-xs text-[#5E6B60]">
        <span>{t.login.footer}</span>
        <span>{t.nav.footerDisclaimer}</span>
      </footer>
    </div>
  );
}
