import { useLocation } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { publicApi } from '../api/index.js';
import WebsiteChatbot from './WebsiteChatbot.jsx';
import SiteHeader from './site/SiteHeader.jsx';
import SiteFooter from './site/SiteFooter.jsx';
import { useTilt3D } from './site/Motion3D.jsx';
import { ScrollChrome, SkipLink, StorageNotice } from './site/SiteExtras.jsx';

const AUTH_ONLY_PATHS = ['/login', '/register', '/forgot-password', '/reset-password', '/verify-email'];
const WORKSPACE_PATHS = ['/admin', '/user'];
// Pages that do not open with a full-bleed hero need space below the fixed header.
const OFFSET_PATHS = ['/account', '/dashboard'];

export default function Layout({ children }) {
  const location = useLocation();
  useTilt3D();
  const isWorkspace = WORKSPACE_PATHS.some((path) => location.pathname === path || location.pathname.startsWith(`${path}/`));
  const hotelQuery = useQuery({
    queryKey: ['public-hotels'],
    queryFn: () => publicApi.hotels(),
    enabled: !isWorkspace && !AUTH_ONLY_PATHS.includes(location.pathname),
  });
  const hotel = hotelQuery.data?.hotels?.[0];

  // Auth pages are standalone: no navbar, no footer.
  if (AUTH_ONLY_PATHS.includes(location.pathname)) {
    return <div className="app-shell auth-only">{children}</div>;
  }
  if (isWorkspace) {
    return children;
  }

  const offset = OFFSET_PATHS.includes(location.pathname);
  return (
    <div className="vh">
      <SkipLink />
      <SiteHeader hotel={hotel} />
      <ScrollChrome />
      <main id="main-content" tabIndex={-1} className={offset ? 'vh-main vh-main--offset' : 'vh-main'}>
        {children}
      </main>
      <WebsiteChatbot />
      <StorageNotice />
      <SiteFooter hotel={hotel} />
    </div>
  );
}
