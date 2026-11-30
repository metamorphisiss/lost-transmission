import Link from 'next/link';
import { Clock } from './Clock';
import { SoundToggle } from './SoundToggle';

/** Dark-style navigation: everything lives in the corners, the centre stays empty. */
export function CornerNav({ home = true, skip = false }: { home?: boolean; skip?: boolean }) {
  return (
    <header className="pointer-events-none fixed inset-0 z-40">
      <nav aria-label="Station" className="pointer-events-auto absolute left-4 top-4 sm:left-6 sm:top-5">
        {home ? (
          <Link href="/" className="label inline-flex min-h-11 items-center text-lettering hover:text-phosphor">&larr; Home</Link>
        ) : (
          <span className="label inline-flex min-h-11 items-center text-lettering">KLST</span>
        )}
      </nav>
      <div className="pointer-events-auto absolute right-4 top-4 flex min-h-11 items-center sm:right-6 sm:top-5"><Clock /></div>
      <div className="pointer-events-auto absolute bottom-3 left-4 sm:bottom-5 sm:left-6"><SoundToggle showHint /></div>
      {skip && (
        <a href="#exit" className="label pointer-events-auto absolute bottom-3 right-4 inline-flex min-h-11 items-center text-lettering-muted hover:text-lettering sm:bottom-5 sm:right-6">
          Skip to exit &darr;
        </a>
      )}
    </header>
  );
}
