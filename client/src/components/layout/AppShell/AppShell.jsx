import { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import BottomTabBar from '../BottomTabBar/BottomTabBar';
import NavDrawer from '../NavDrawer/NavDrawer';
import Sidebar from '../Sidebar/Sidebar';
import TabletTopBar from '../TabletTopBar/TabletTopBar';
import { NAV_ITEMS } from '../navItems';
import { useBreakpoint } from '../../../hooks/useBreakpoint';
import useAuth from '../../../hooks/useAuth';
import styles from './AppShell.module.css';

/*
 * Sub-pages — Motorcycle Edit, Workshop Edit, Log Service, Service Detail —
 * are the routes that are NOT one of the five nav destinations. On mobile the
 * export gives those an App Bar and hides the tab bar (artboards L1459, L3320,
 * L6018, L7558), so that rule is derived from the route rather than hardcoded
 * per page.
 */
function isNavRoute(pathname) {
  return NAV_ITEMS.some((item) => item.to === pathname);
}

export default function AppShell() {
  const breakpoint = useBreakpoint();
  const { pathname } = useLocation();
  const [navOpen, setNavOpen] = useState(false);
  // The signed-in user, from GET /api/auth/me — no longer a mock fixture.
  const { user: currentUser } = useAuth();

  const showTabBar = breakpoint === 'mobile' && isNavRoute(pathname);

  return (
    <div className={styles.shell}>
      <div className={styles.sidebarSlot}>
        <Sidebar user={currentUser} />
      </div>

      <div className={styles.body}>
        {breakpoint === 'tablet' && (
          <TabletTopBar user={currentUser} onOpenNav={() => setNavOpen(true)} />
        )}

        <main className={styles.main}>
          <Outlet />
        </main>

        {showTabBar && <BottomTabBar />}
      </div>

      {breakpoint === 'tablet' && (
        <NavDrawer
          open={navOpen}
          user={currentUser}
          onClose={() => setNavOpen(false)}
        />
      )}
    </div>
  );
}
