interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<BrandLogoProps['size']>, string> = {
  sm: 'w-7 h-7',
  md: 'w-9 h-9',
  lg: 'w-11 h-11',
};

export function BrandLogo({ size = 'sm', className = '' }: BrandLogoProps) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
      className={`${SIZE_CLASSES[size]} shrink-0 ${className}`.trim()}
    >
      <rect width="40" height="40" rx="11" fill="#175233" />
      <circle cx="30" cy="10.5" r="3.6" fill="#E9C46A" />
      <path
        d="M20 32.5C20 26.2 20.3 20.6 21.2 16.2"
        stroke="#FBF9F4"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path
        d="M21.2 16.8C17.5 13.1 12.5 11.9 8.2 13.4C12 15.3 16 17.1 21.2 16.8Z"
        fill="#A7DFB9"
      />
      <path
        d="M21.2 16.2C24.4 11.5 29.4 10 33.1 11.5C29.4 14 25.6 16.2 21.2 16.2Z"
        fill="#FBF9F4"
      />
      <path
        d="M20.9 17.5C15.9 17.2 11.2 19.4 8.8 22.8C12.8 21.8 17.2 20.6 20.9 17.5Z"
        fill="#FBF9F4"
      />
      <path
        d="M21.6 17.2C26.2 17.2 30.3 19.7 32.5 23.1C28.8 21.6 25 20 21.6 17.2Z"
        fill="#A7DFB9"
      />
      <path
        d="M20.9 16.2C19.7 11.2 20.6 7.5 23.1 5C23.4 8.7 22.8 12.8 20.9 16.2Z"
        fill="#E9C46A"
      />
    </svg>
  );
}
