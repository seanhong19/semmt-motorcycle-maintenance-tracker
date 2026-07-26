import { Bike, Gauge, History, Store, User } from 'lucide-react';

/*
 * The five destinations, shared by the desktop Sidebar, the tablet NavDrawer
 * and the mobile BottomTabBar. The export duplicated this list across six
 * sidebars and six tab bars, each with a different item hardcoded active.
 * Icons match the export's `data-icon-name` attributes exactly.
 */
export const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: Gauge },
  { to: '/motorcycles', label: 'Motorcycles', icon: Bike },
  { to: '/workshops', label: 'Workshops', icon: Store },
  { to: '/history', label: 'History', icon: History },
  { to: '/profile', label: 'Profile', icon: User },
];
