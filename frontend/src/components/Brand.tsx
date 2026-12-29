import { GraduationCap } from 'lucide-react';
import { Link } from 'react-router-dom';

export function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <Link
      className={`brand ${compact ? 'brand-compact' : ''}`}
      to="/"
      aria-label="PFE Campus, accueil"
    >
      <span className="brand-mark">
        <GraduationCap size={25} strokeWidth={1.6} />
      </span>
      <span>
        PFE<span className="brand-light">Campus</span>
        <small>UN AVENIR À CONSTRUIRE</small>
      </span>
    </Link>
  );
}
