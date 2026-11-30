import type { Metadata } from 'next';
import { Station } from '@/components/k/Station';
import './klst.css';

export const metadata: Metadata = {
  title: 'Nothing is broadcasting here · KLST',
  robots: { index: false },
};

/**
 * Next.js renders this for every URL that matches no route, at any depth,
 * with a real HTTP 404 status. Every scene is server-rendered first, so the
 * explanation and the way home are in the HTML before any JavaScript runs.
 */
export default function NotFound() {
  return (
    <div className="klst relative min-h-dvh overflow-x-clip">
      <Station />
      <noscript>
        <p style={{ padding: 16 }}>This page doesn&rsquo;t exist. <a href="/">Return home</a>.</p>
      </noscript>
    </div>
  );
}
