import type { Metadata, Viewport } from 'next';
import '@fontsource-variable/jost';
import '@fontsource/jetbrains-mono/400.css';
import '@fontsource/jetbrains-mono/500.css';
import '@fontsource/major-mono-display/400.css';
import '@fontsource/big-shoulders-display/700';
import '@fontsource/big-shoulders-display/800';
import './globals.css';

export const metadata: Metadata = {
  title: 'KLST · The Last Transmission',
  description: 'A dead radio station that still broadcasts through every page that does not exist.',
  icons: { icon: '/favicon.ico' },
};
export const viewport: Viewport = { themeColor: '#12090c', width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <a href="#main" className="skip-link label">Skip to content</a>
        {children}
      </body>
    </html>
  );
}
