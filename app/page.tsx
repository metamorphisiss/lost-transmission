import { cookies } from 'next/headers';
import { CornerNav } from '@/components/chrome/CornerNav';
import { Radio } from '@/components/landing/Radio';
import { Boot } from '@/components/chrome/Boot';
import { Intro } from '@/components/chrome/Intro';

export default async function Home({ searchParams }: { searchParams: Promise<{ arrived?: string; intro?: string }> }) {
  const { arrived, intro } = await searchParams;
  // the full story plays on a first visit (or on request); after that the short loader
  const seen = (await cookies()).get('klst-intro')?.value === '1' && intro !== '1';
  return (
    <>
      {arrived !== '1' && (seen ? <Boot /> : <Intro />)}
      <CornerNav home={false} />
      <Radio arrived={arrived === '1'} />
    </>
  );
}
