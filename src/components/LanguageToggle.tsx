import { useLanguage } from '../i18n/LanguageContext';

export function LanguageToggle() {
  const { language, setLanguage, t } = useLanguage();

  return (
    <div
      role="group"
      aria-label={t.langToggleLabel}
      dir="ltr"
      className="inline-flex items-center rounded-xl border border-[#D8CCB4] bg-[#F6F2E9] p-0.5 shrink-0"
    >
      <button
        type="button"
        onClick={() => setLanguage('en')}
        aria-pressed={language === 'en'}
        className={`min-h-[36px] px-2.5 py-1 rounded-lg text-xs font-bold tracking-wide transition-colors cursor-pointer ${
          language === 'en'
            ? 'bg-[#1F6B43] text-white'
            : 'text-[#465449] hover:text-[#152419]'
        }`}
      >
        {t.langEn}
      </button>
      <button
        type="button"
        onClick={() => setLanguage('ar')}
        aria-pressed={language === 'ar'}
        className={`min-h-[36px] px-2.5 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
          language === 'ar'
            ? 'bg-[#1F6B43] text-white'
            : 'text-[#465449] hover:text-[#152419]'
        }`}
      >
        {t.langAr}
      </button>
    </div>
  );
}
