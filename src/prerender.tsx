import ChristmasLanding from './components/seasonal/ChristmasLanding';
import SeasonFeature from './components/seasonal/SeasonFeature';
import SeasonArchive from './components/matches/SeasonArchive';
import { StaticRouter } from 'react-router-dom';
import { SeasonProvider } from './seasonal/SeasonProvider';
import { seasonForDate } from './seasonal/calendar.mjs';
import { Header } from './components/layout/Header';
import { Footer } from './components/layout/Footer';
import { HomePage } from './pages/HomePage';
import { PremierPage } from './pages/PremierPage';
import { RosterPage } from './pages/RosterPage';
import { ContentPage } from './pages/ContentPage';
import { AboutPage } from './pages/AboutPage';

const pages = {
  // Only the browser needs lazy editions. Complete the static document
  // without React's inline Suspense patches, which are blocked by CSP.
  '/': () => <HomePage staticChristmas={<ChristmasLanding />} staticFeature={<SeasonFeature />} />,
  '/esports/valorant/premier': () => <PremierPage staticArchive={<SeasonArchive />} />,
  '/esports/valorant/roster': RosterPage,
  '/content': ContentPage,
  '/company': AboutPage,
};
export function staticPage(path: keyof typeof pages, player?: string) {
  const Page = pages[path];
  const area = path.split('/')[1] || 'home';
  return <StaticRouter location={player ? path + '?player=' + encodeURIComponent(player) : path}><SeasonProvider><div data-season={seasonForDate()} className={`shush-root min-h-screen bg-shush-bg text-shush-text route-${area}`}><a className="skip-link" href="#main-content">Saltar para o conteúdo</a><Header /><main id="main-content" tabIndex={-1}><div className="route-frame"><Page /></div></main><Footer /></div></SeasonProvider></StaticRouter>;
}
