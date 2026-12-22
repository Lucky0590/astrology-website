import { lazy } from 'react';

// Affiliate dashboard (F01-F10), link tracking and admin affiliate screens.
export const affiliateRoutes = [
  ['/affiliate', lazy(() => import('./pages/Landing.jsx')), 'Affiliate programme'],
  ['/affiliate/sign-in', lazy(() => import('./pages/SignIn.jsx')), 'Affiliate sign in'],
  ['/affiliate/reset', lazy(() => import('./pages/Reset.jsx')), 'Reset password'],
  ['/affiliate/dashboard', lazy(() => import('./pages/Dashboard.jsx')), 'Affiliate dashboard'],
  ['/affiliate/links', lazy(() => import('./pages/Links.jsx')), 'Links and codes'],
  ['/affiliate/referrals', lazy(() => import('./pages/Referrals.jsx')), 'Referrals'],
  ['/affiliate/earnings', lazy(() => import('./pages/Earnings.jsx')), 'Earnings and commission'],
  ['/affiliate/reports', lazy(() => import('./pages/Reports.jsx')), 'Reports'],
  ['/affiliate/withdrawals', lazy(() => import('./pages/Withdrawals.jsx')), 'Withdrawals'],
  ['/affiliate/profile', lazy(() => import('./pages/Profile.jsx')), 'Profile and bank'],
  ['/affiliate/support', lazy(() => import('./pages/Support.jsx')), 'Affiliate support'],
  ['/admin/affiliates', lazy(() => import('./pages/Admin.jsx')), 'Affiliate admin'],
  ['/r/:code', lazy(() => import('./pages/RefRedirect.jsx')), 'Opening'],
].map(([path, Component, title]) => ({ path, Component, title }));
