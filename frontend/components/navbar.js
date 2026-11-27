'use client';
import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import NotificationBell from './NotificationBell';

export default function Navbar() {
  const { user } = useAuth();
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const bottomItems = [
    { href: '/dashboard', label: 'Dashboard', icon: '▦' },
    { href: '/requests', label: 'Requests', icon: '▤' },
    { href: '/approvals', label: 'Approvals', icon: '✓', restricted: true },
    { href: '/notifications', label: 'Alerts', icon: '◉' },
    { href: '/settings', label: 'Settings', icon: '⚙' },
  ];
  const isActive = (href) => pathname === href || pathname.startsWith(href + '/');
  return (
    <>
      <header className="nav">
        <Link href="/dashboard" className="brand">
          <span className="brand-mark">SC</span>
          <span className="brand-name">Smart Campus</span>
        </Link>

        <nav className="top-nav" aria-label="Main navigation">
          <Link className={isActive('/dashboard') ? 'active' : ''} href="/dashboard">Dashboard</Link>
          <Link className={isActive('/requests') ? 'active' : ''} href="/requests">Requests</Link>
          {user?.role !== 'student' && <Link className={isActive('/approvals') ? 'active' : ''} href="/approvals">Approvals</Link>}
          {user?.role === 'admin' && <Link className={isActive('/users') ? 'active' : ''} href="/users">Users</Link>}
          <Link className={isActive('/notifications') ? 'active' : ''} href="/notifications">Notifications</Link>
          <Link className={isActive('/settings') ? 'active' : ''} href="/settings">Settings</Link>
        </nav>

        <div className="nav-actions">
          <NotificationBell />
          <Link href="/settings" className="avatar" title={user?.name}>{user?.name?.charAt(0)?.toUpperCase() || 'U'}</Link>
        </div>

        <button
          type="button"
          className="mobile-menu-button"
          aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((open) => !open)}
        >
          <span aria-hidden="true">☰</span>
        </button>

        {menuOpen && (
          <nav className="mobile-dropdown" aria-label="Mobile navigation">
            <Link className={isActive('/dashboard') ? 'active' : ''} href="/dashboard" onClick={() => setMenuOpen(false)}>
              <span>▦</span> Dashboard
            </Link>
            <Link className={isActive('/requests') ? 'active' : ''} href="/requests" onClick={() => setMenuOpen(false)}>
              <span>▤</span> Requests
            </Link>
            {user?.role !== 'student' && (
              <Link className={isActive('/approvals') ? 'active' : ''} href="/approvals" onClick={() => setMenuOpen(false)}>
                <span>✓</span> Approvals
              </Link>
            )}
            <Link className={isActive('/notifications') ? 'active' : ''} href="/notifications" onClick={() => setMenuOpen(false)}>
              <span>◉</span> Notifications
            </Link>
            <Link className={isActive('/settings') ? 'active' : ''} href="/settings" onClick={() => setMenuOpen(false)}>
              <span>⚙</span> Settings
            </Link>
          </nav>
        )}
      </header>

      <nav className={`bottom-nav ${user?.role === 'student' ? 'student-bottom-nav' : ''}`} aria-label="Mobile bottom navigation">
        {bottomItems.filter((item) => !item.restricted || user?.role !== 'student').map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={isActive(item.href) ? 'active' : ''}
          >
            <span aria-hidden="true">{item.icon}</span>
            <small>{item.label}</small>
          </Link>
        ))}
      </nav>
    </>
  );
}