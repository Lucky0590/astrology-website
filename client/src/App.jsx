import React, { Suspense, useEffect } from 'react';
import { Routes, Route, useLocation } from 'react-router-dom';
import { pages } from './pages/index.js';
import { affiliateRoutes } from './affiliate/routes.js';
const NotFound = pages.find((p) => p.path === '/not-found').Component;

const TITLES = {
  '/': 'Home', '/sign-in': 'Sign in', '/search': 'Search results', '/astrologers': 'Talk to an astrologer',
  '/profile': 'Astrologer profile', '/consult': 'Consultation room', '/session-summary': 'Session summary',
  '/book': 'Book a session', '/wallet': 'Wallet', '/shop': 'Shop', '/product': 'Product', '/cart': 'Cart',
  '/checkout': 'Checkout', '/orders': 'My orders', '/horoscope': 'Horoscope and blog', '/live': 'Live sessions',
  '/dashboard': 'My account', '/account': 'Profile and settings', '/consultations': 'My consultations',
  '/refer': 'Refer and offers', '/account/affiliate': 'Affiliate earnings', '/help': 'Help and tickets', '/legal': 'Legal', '/not-found': 'Page not found',
};

function ScrollAndTitle() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    const aff = affiliateRoutes.find((r) => r.path === pathname || (r.path.startsWith('/r/') && pathname.startsWith('/r/')));
    document.title = (TITLES[pathname] || aff?.title || 'Page not found') + ' · [Brand name]';
    if (hash) {
      const el = document.getElementById(hash.slice(1));
      if (el) { el.scrollIntoView(); return; }
    }
    window.scrollTo(0, 0);
  }, [pathname, hash]);
  return null;
}

export default function App() {
  return (
    <>
      <ScrollAndTitle />
      <Suspense fallback={<div style={{ minHeight: '100vh', background: '#FFF8EA' }} />}>
      <Routes>
        {pages.map(({ path, Component }) => (
          <Route key={path} path={path} element={<Component />} />
        ))}
        {affiliateRoutes.map(({ path, Component }) => (
          <Route key={path} path={path} element={<Component />} />
        ))}
        <Route path="*" element={<NotFound />} />
      </Routes>
      </Suspense>
    </>
  );
}
