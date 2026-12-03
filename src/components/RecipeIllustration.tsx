interface Props {
  theme: string;
  alt: string;
  className?: string;
}

const PALETTES: Record<string, { bg: string; plate: string; accent: string; herb: string }> = {
  skillet: { bg: '#F4EAE0', plate: '#3E3A35', accent: '#D97736', herb: '#2B5B3F' },
  bowl: { bg: '#E7EFE8', plate: '#FAF7F2', accent: '#C86D3B', herb: '#2B5B3F' },
  pot: { bg: '#F5EBDD', plate: '#9A4A18', accent: '#E69F45', herb: '#3E704D' },
  toast: { bg: '#F8EFE2', plate: '#D4A373', accent: '#B94A2C', herb: '#2B5B3F' },
  sheet: { bg: '#EAEFE8', plate: '#5C6358', accent: '#4D7C5F', herb: '#D97736' },
  salad: { bg: '#E5EFE6', plate: '#FFFFFF', accent: '#3B7A57', herb: '#C85A32' },
};

export function RecipeIllustration({ theme, alt, className = '' }: Props) {
  const p = PALETTES[theme] ?? PALETTES.bowl;

  return (
    <div
      className={`relative overflow-hidden ${className}`}
      style={{ backgroundColor: p.bg }}
      role="img"
      aria-label={alt}
    >
      <svg
        viewBox="0 0 320 180"
        className="h-full w-full"
        aria-hidden="true"
        focusable="false"
      >
        <circle cx="275" cy="35" r="42" fill={p.herb} opacity="0.12" />
        <circle cx="48" cy="145" r="36" fill={p.accent} opacity="0.14" />

        {theme === 'skillet' && (
          <>
            <rect x="210" y="83" width="70" height="14" rx="7" fill={p.plate} />
            <circle cx="150" cy="90" r="62" fill={p.plate} />
            <circle cx="150" cy="90" r="50" fill="#FAF7F2" opacity="0.12" />
            <circle cx="132" cy="78" r="16" fill={p.accent} />
            <circle cx="168" cy="100" r="14" fill="#F2C14E" />
            <circle cx="164" cy="74" r="9" fill={p.herb} />
            <circle cx="136" cy="108" r="10" fill={p.herb} />
          </>
        )}

        {theme === 'bowl' && (
          <>
            <ellipse cx="160" cy="96" rx="72" ry="52" fill={p.plate} stroke="#D6CFC2" strokeWidth="4" />
            <ellipse cx="160" cy="94" rx="56" ry="38" fill={p.accent} opacity="0.22" />
            <circle cx="140" cy="88" r="16" fill={p.herb} opacity="0.85" />
            <circle cx="174" cy="90" r="18" fill={p.accent} opacity="0.9" />
            <circle cx="156" cy="108" r="13" fill="#E6B655" />
          </>
        )}

        {theme === 'pot' && (
          <>
            <rect x="76" y="76" width="22" height="12" rx="6" fill={p.plate} />
            <rect x="222" y="76" width="22" height="12" rx="6" fill={p.plate} />
            <rect x="94" y="60" width="132" height="84" rx="26" fill={p.plate} />
            <ellipse cx="160" cy="60" rx="66" ry="18" fill={p.accent} />
            <circle cx="142" cy="59" r="7" fill={p.herb} />
            <circle cx="176" cy="62" r="6" fill="#FAF7F2" opacity="0.85" />
            <path d="M135 32c0-8 8-8 8-16M160 28c0-8 8-8 8-16M185 32c0-8 8-8 8-16" stroke={p.herb} strokeWidth="3" strokeLinecap="round" fill="none" opacity="0.45" />
          </>
        )}

        {theme === 'toast' && (
          <>
            <rect x="78" y="46" width="84" height="92" rx="16" fill={p.plate} />
            <rect x="90" y="58" width="60" height="68" rx="10" fill="#FAF7F2" opacity="0.65" />
            <rect x="158" y="54" width="84" height="92" rx="16" fill="#C68B59" />
            <rect x="170" y="66" width="60" height="68" rx="10" fill="#FAF7F2" opacity="0.65" />
            <circle cx="120" cy="92" r="14" fill={p.accent} />
            <circle cx="200" cy="98" r="14" fill={p.herb} />
          </>
        )}

        {theme === 'sheet' && (
          <>
            <rect x="64" y="42" width="192" height="98" rx="14" fill={p.plate} />
            <rect x="74" y="52" width="172" height="78" rx="8" fill="#FAF7F2" opacity="0.88" />
            <circle cx="115" cy="84" r="14" fill={p.accent} />
            <circle cx="160" cy="96" r="15" fill={p.herb} />
            <circle cx="205" cy="82" r="13" fill={p.accent} />
            <circle cx="142" cy="72" r="9" fill="#E6B655" />
          </>
        )}

        {theme === 'salad' && (
          <>
            <circle cx="160" cy="92" r="62" fill={p.plate} stroke="#D6CFC2" strokeWidth="4" />
            <circle cx="142" cy="84" r="22" fill={p.accent} opacity="0.8" />
            <circle cx="178" cy="86" r="20" fill="#5D9E6E" opacity="0.85" />
            <circle cx="160" cy="108" r="18" fill="#70A97E" opacity="0.85" />
            <circle cx="148" cy="96" r="8" fill={p.herb} />
            <circle cx="176" cy="100" r="8" fill="#E05A47" />
          </>
        )}
      </svg>
    </div>
  );
}
