import { Baseball, Basketball, ChessKnight, Football, Gamepad2, Shuttlecock, TableTennis, TennisBall, Trophy, Volleyball, type LucideIcon } from 'lucide-react';
import type { SVGProps } from 'react';
import { sportIconKey, type SportIconKey } from '@/lib/sport-icon';

type P = SVGProps<SVGSVGElement>;
const svg = (children: React.ReactNode) =>
  function Custom(p: P) {
    return (
      <svg xmlns="http://www.w3.org/2000/svg" width={24} height={24} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...p}>
        {children}
      </svg>
    );
  };

// Cricket: a bat leaning across, with a ball beside it.
const Cricket = svg(<>
  <path d="m4 20 2 0 9.5-9.5-2-2L4 18z" />
  <path d="m13.5 8.5 5-5 2 2-5 5" />
  <circle cx="18" cy="18" r="2.5" />
</>);
// Kabaddi: a raider reaching out mid-stride.
const Kabaddi = svg(<>
  <circle cx="14" cy="4" r="2" />
  <path d="M13 7 10 13l4 2-1 6" />
  <path d="m10 13-4 7" />
  <path d="M12 9 7 8" />
  <path d="m13 8 6 2" />
</>);

const ICONS: Record<SportIconKey, LucideIcon | ((p: P) => React.ReactElement)> = {
  basketball: Basketball, shuttlecock: Shuttlecock, football: Football, volleyball: Volleyball,
  'chess-knight': ChessKnight, 'table-tennis': TableTennis, 'tennis-ball': TennisBall,
  'gamepad-2': Gamepad2, baseball: Baseball, cricket: Cricket, kabaddi: Kabaddi, trophy: Trophy,
};

export function SportIcon({ name, className }: { name: string; className?: string }) {
  const Icon = ICONS[sportIconKey(name)];
  return <Icon aria-hidden="true" strokeWidth={2} className={className} />;
}
