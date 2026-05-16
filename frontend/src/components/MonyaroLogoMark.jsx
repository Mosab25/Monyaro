export default function MonyaroLogoMark({ variant = 'mark', size = 'md' }) {
  const sizeClass = size === 'sm' ? 'h-10 w-10 text-lg' : size === 'lg' ? 'h-14 w-14 text-2xl' : 'h-11 w-11 text-xl';

  return (
    <span className={`inline-flex items-center gap-2 ${variant === 'mark' ? '' : 'w-full'}`}>
      <span
        className={`monyaro-logo-mark ${sizeClass} inline-flex shrink-0 items-center justify-center rounded-2xl font-black`}
        aria-label="Monyaro logo mark"
      >
        M
      </span>
      {variant === 'full' && <span className="truncate text-lg font-bold text-lavender-white">Monyaro</span>}
    </span>
  );
}
