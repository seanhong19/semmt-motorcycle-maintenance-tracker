import { useEffect } from 'react';
import { matchPath, useLocation } from 'react-router-dom';

/*
 * Sets document.title from the current route.
 *
 * Deliberately ONE central table rather than a useDocumentTitle(...) call in
 * each page. Several screens render a child panel inside themselves —
 * /motorcycles/new draws MotorcycleEditPanel inside MotorcyclesPage — and React
 * runs a child's effects BEFORE its parent's. Per-page calls would mean the
 * parent always wrote last and won, so the panel routes could never title
 * themselves: /motorcycles/new would read "Motorcycles". Matching the path in
 * one place sidesteps the ordering entirely.
 *
 * Titles are the screen name first, because a browser tab truncates the end and
 * a row of tabs all reading "SEMMT — Motorc…" tells you nothing.
 */

const SUFFIX = 'SEMMT';

/*
 * matchPath defaults to an exact match, so "/motorcycles" does not swallow
 * "/motorcycles/new". Order is still most-specific-first for readability.
 */
const ROUTE_TITLES = [
  ['/login', 'Log in'],
  ['/register', 'Create account'],
  ['/dashboard', 'Dashboard'],

  ['/motorcycles/new', 'Add motorcycle'],
  ['/motorcycles/:id/edit', 'Edit motorcycle'],
  ['/motorcycles', 'Motorcycles'],

  ['/workshops/new', 'Add workshop'],
  ['/workshops/:id/edit', 'Edit workshop'],
  ['/workshops', 'Workshops'],

  ['/services/new', 'Log service'],

  ['/history/:id', 'Service record'],
  ['/history', 'Service history'],

  ['/profile/edit', 'Edit profile'],
  ['/profile/password', 'Change password'],
  ['/profile/notifications', 'Notification preferences'],
  ['/profile', 'Profile'],
];

/** The full name, for the root redirect and anything unmatched. */
export const DEFAULT_TITLE = 'SEMMT — Motorcycle Maintenance Tracker';

export function titleForPath(pathname) {
  const match = ROUTE_TITLES.find(([pattern]) => matchPath(pattern, pathname));
  return match ? `${match[1]} · ${SUFFIX}` : DEFAULT_TITLE;
}

export default function useDocumentTitle() {
  const { pathname } = useLocation();

  useEffect(() => {
    document.title = titleForPath(pathname);
  }, [pathname]);
}
