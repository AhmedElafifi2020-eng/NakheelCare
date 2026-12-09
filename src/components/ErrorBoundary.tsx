import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import {
  LANGUAGE_STORAGE_KEY,
  TRANSLATIONS,
  type Language,
} from '../i18n/translations';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

function getFallbackLanguage(): Language {
  try {
    const saved = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
    if (saved === 'ar' || saved === 'en') return saved;
  } catch {
    // Ignore storage error
  }
  return 'en';
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    const lang = getFallbackLanguage();
    return {
      hasError: true,
      errorMessage: error.message || TRANSLATIONS[lang].app.errorBoundaryTitle,
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('NakheelCare ErrorBoundary:', error, info);
  }

  render() {
    if (this.state.hasError) {
      const lang = getFallbackLanguage();
      const t = TRANSLATIONS[lang];
      return (
        <div
          dir={lang === 'ar' ? 'rtl' : 'ltr'}
          lang={lang}
          className="min-h-screen bg-[#F6F2E9] text-[#1A291E] flex items-center justify-center p-6"
        >
          <div className="w-full max-w-md bg-[#FBF9F4] rounded-3xl border border-[#DFD5C0] p-6 shadow-sm space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-800 flex items-center justify-center">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h1 className="text-xl font-bold text-[#1A291E]">{t.app.errorBoundaryTitle}</h1>
            <p className="text-sm text-[#4A5A4E] leading-relaxed">
              {t.app.errorBoundaryBody}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-[#1F6B43] hover:bg-[#175233] text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>{t.app.errorBoundaryReload}</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
