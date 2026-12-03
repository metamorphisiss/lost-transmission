import { CornerNav } from '@/components/chrome/CornerNav';
import { Radio } from '@/components/landing/Radio';
import { Boot } from '@/components/chrome/Boot';

export default async function Home({ searchParams }: { searchParams: Promise<{ arrived?: string }> }) {
  const { arrived } = await searchParams;
  return (
    <>
      {arrived !== '1' && <Boot />}
      <CornerNav home={false} />
      <Radio arrived={arrived === '1'} />
    </>
  );
}
