import { lazy, Suspense, type ReactNode } from 'react';
import { HomeHub } from '../components/home/HomeHub';
import { CoreHero } from '../components/seasonal/CoreHero';
import { SignalSection } from '../components/seasonal/SignalSection';
import { useSeason } from '../seasonal/SeasonProvider';

const ChristmasLanding = lazy(() => import('../components/seasonal/ChristmasLanding'));
const SeasonFeature = lazy(() => import('../components/seasonal/SeasonFeature'));

export function HomePage({ staticChristmas, staticFeature }: {
  staticChristmas?: ReactNode;
  staticFeature?: ReactNode;
} = {}) {
  const { id } = useSeason();
  if (id === 'christmas') {
    return staticChristmas ?? <Suspense fallback={<><CoreHero /><SignalSection /><HomeHub /></>}>
      <ChristmasLanding />
    </Suspense>;
  }
  return <>
    <CoreHero />
    {id !== 'base' && (
      staticFeature ?? <Suspense fallback={<div aria-hidden="true" style={{ minHeight: 'clamp(488px, 65svh, 760px)' }} />}>
        <SeasonFeature />
      </Suspense>
    )}
    <HomeHub />
    <SignalSection />
  </>;
}
