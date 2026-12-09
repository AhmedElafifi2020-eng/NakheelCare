interface SkeletonLoaderProps {
  variant: 'dashboard' | 'farm' | 'check' | 'irrigation' | 'history' | 'weather';
  label?: string;
}

const BLOCK = 'rounded-2xl bg-[#EAE1CE]/80 animate-pulse motion-reduce:animate-none';

export function SkeletonLoader({ variant, label }: SkeletonLoaderProps) {
  if (variant === 'weather') {
    return (
      <div
        role="status"
        aria-label={label}
        className="space-y-4"
      >
        {label && <span className="sr-only">{label}</span>}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="bg-[#FBF9F4] rounded-3xl border border-[#DFD5C0] p-5 shadow-sm space-y-3"
            >
              <div className={`h-3.5 w-28 ${BLOCK}`} />
              <div className={`h-9 w-36 ${BLOCK}`} />
              <div className={`h-3 w-24 ${BLOCK}`} />
            </div>
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 bg-[#FBF9F4] rounded-3xl border border-[#DFD5C0] p-5 sm:p-6 shadow-sm space-y-4">
            <div className={`h-5 w-32 ${BLOCK}`} />
            <div className="grid grid-cols-2 gap-3">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className={`h-20 ${BLOCK}`} />
              ))}
            </div>
            <div className={`h-12 w-full ${BLOCK}`} />
          </div>
          <div className="lg:col-span-7 bg-[#FBF9F4] rounded-3xl border border-[#DFD5C0] p-5 sm:p-6 shadow-sm space-y-3">
            <div className={`h-5 w-44 ${BLOCK}`} />
            {[0, 1, 2].map((i) => (
              <div key={i} className={`h-20 w-full ${BLOCK}`} />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (variant === 'dashboard') {
    return (
      <div role="status" aria-label={label} className="space-y-6">
        {label && <span className="sr-only">{label}</span>}
        {/* Hero skeleton */}
        <div className="bg-[#FBF9F4] rounded-3xl border border-[#DFD5C0] p-5 sm:p-7 shadow-sm space-y-4">
          <div className={`h-7 w-48 ${BLOCK}`} />
          <div className={`h-5 w-72 max-w-full ${BLOCK}`} />
          <div className="grid grid-cols-2 sm:flex gap-3 pt-1">
            <div className={`h-12 w-full sm:w-44 ${BLOCK}`} />
            <div className={`h-12 w-full sm:w-44 ${BLOCK}`} />
          </div>
        </div>
        {/* KPI skeleton */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3.5 sm:gap-4">
          {[0, 1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className={`${
                i === 0 ? 'col-span-2 lg:col-span-1' : ''
              } bg-[#FBF9F4] rounded-3xl border border-[#DFD5C0] p-4 sm:p-5 shadow-sm space-y-2.5`}
            >
              <div className={`h-3 w-20 ${BLOCK}`} />
              <div className={`h-7 w-24 ${BLOCK}`} />
              <div className={`h-3 w-16 ${BLOCK}`} />
            </div>
          ))}
        </div>
        {/* Chart + Alerts skeleton */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-[#FBF9F4] rounded-3xl border border-[#DFD5C0] p-5 sm:p-6 shadow-sm space-y-4">
            <div className={`h-5 w-48 ${BLOCK}`} />
            <div className={`h-60 w-full ${BLOCK}`} />
          </div>
          <div className="lg:col-span-5 bg-[#FBF9F4] rounded-3xl border border-[#DFD5C0] p-5 sm:p-6 shadow-sm space-y-3">
            <div className={`h-5 w-36 ${BLOCK}`} />
            {[0, 1, 2].map((i) => (
              <div key={i} className={`h-18 w-full ${BLOCK}`} />
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div role="status" aria-label={label} className="space-y-6">
      {label && <span className="sr-only">{label}</span>}
      <div className="space-y-2">
        <div className={`h-8 w-44 ${BLOCK}`} />
        <div className={`h-4 w-72 max-w-full ${BLOCK}`} />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 bg-[#FBF9F4] rounded-3xl border border-[#DFD5C0] p-5 sm:p-6 shadow-sm space-y-4">
          <div className={`h-11 w-full ${BLOCK}`} />
          <div className={`h-11 w-full ${BLOCK}`} />
          <div className={`h-24 w-full ${BLOCK}`} />
          <div className={`h-12 w-full ${BLOCK}`} />
        </div>
        <div className="lg:col-span-6 bg-[#FBF9F4] rounded-3xl border border-[#DFD5C0] p-5 sm:p-6 shadow-sm space-y-4">
          <div className={`h-5 w-40 ${BLOCK}`} />
          <div className={`h-64 w-full ${BLOCK}`} />
        </div>
      </div>
    </div>
  );
}
