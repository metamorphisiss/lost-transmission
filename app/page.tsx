import { CornerNav } from '@/components/chrome/CornerNav';
import { Radio } from '@/components/landing/Radio';

export default async function Home({ searchParams }: { searchParams: Promise<{ arrived?: string }> }) {
  const { arrived } = await searchParams;
  return (
    <>
      <CornerNav home={false} />
      <Radio arrived={arrived === '1'} />
    </>
  );
}
