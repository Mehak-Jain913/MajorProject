import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { Menu, Bell, ChevronDown, LogOut, Check, Building2 } from 'lucide-react';
import { Badge } from '../ui/Badge';
import { useToast } from '../../hooks/useToast';
import { useAuth } from '../../hooks/useAuth';
import { useNotifications } from '../../hooks/useNotifications';

/**
 * Clean Project Manager Top Navigation Bar
 */
export const Topbar = ({ onOpenMobile }) => {
  const navigate = useNavigate();
  const { addToast } = useToast();
  const { user, logout } = useAuth();
  const { notifications, unreadCount, markAsRead } = useNotifications();
  const [showNotifications, setShowNotifications] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);

  const handleLogout = () => {
    setShowUserMenu(false);
    logout();
    addToast({
      title: 'Signed Out',
      message: 'You have been successfully logged out of BuildOps.',
      type: 'info',
    });
    navigate('/login', { replace: true });
  };

  const userName = user?.name || 'Project Manager';
  const userEmail = user?.email || '';
  const userCompany = user?.companyName || '';
  const userInitials = user?.avatarInitials || 'PM';
  const userAvatarUrl = user?.avatarUrl || '';
  const roleLabel = user?.roleName || 'Project Manager';

  return (
    <header className="h-16 bg-white border-b border-slate-200/90 sticky top-0 z-20 px-4 sm:px-6 flex items-center justify-between gap-4">
      {/* Left: Mobile Toggle & Workspace Identity */}
      <div className="flex items-center gap-3 flex-1 min-w-0">
        <button
          onClick={onOpenMobile}
          className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100 hover:text-slate-900 focus:outline-none"
          aria-label="Open Mobile Menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        {userCompany && (
          <div className="hidden sm:flex items-center gap-2 text-xs text-slate-600 font-semibold truncate">
            <Building2 className="w-4 h-4 text-amber-600 shrink-0" />
            <span className="truncate">{userCompany}</span>
          </div>
        )}
      </div>

      {/* Right: Notifications & Authenticated Manager Profile */}
      <div className="flex items-center gap-2.5 sm:gap-3.5 shrink-0">
        {/* Notifications Dropdown */}
        <div className="relative">
          <button
            onClick={() => {
              setShowNotifications(!showNotifications);
              setShowUserMenu(false);
            }}
            className="p-2 rounded-lg text-slate-600 hover:bg-slate-100 hover:text-slate-900 relative transition-colors"
            aria-label="Notifications"
          >
            <Bell className="w-5 h-5" />
            {unreadCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-white">
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            )}
          </button>

          {showNotifications && (
            <div className="absolute right-0 mt-2 w-80 bg-white rounded-xl shadow-xl border border-slate-200 py-2 z-50 animate-in fade-in zoom-in-95">
              <div className="px-4 py-2 border-b border-slate-100 flex items-center justify-between">
                <span className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                  Notifications
                </span>
                <Badge variant={unreadCount > 0 ? 'amber' : 'neutral'} size="sm">
                  {unreadCount} Unread
                </Badge>
              </div>

              <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto">
                {notifications.length === 0 ? (
                  <p className="p-4 text-center text-xs text-slate-400">No notifications yet.</p>
                ) : (
                  notifications.slice(0, 6).map((n) => (
                    <div
                      key={n.id}
                      className={`p-3 hover:bg-slate-50 transition-colors ${
                        !n.read ? 'bg-amber-50/40' : ''
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <h5 className="text-xs font-semibold text-slate-800">{n.title}</h5>
                        {!n.read && (
                          <button
                            type="button"
                            onClick={() => markAsRead(n.id)}
                            className="text-[10px] font-bold text-amber-600 hover:text-amber-700 inline-flex items-center gap-0.5 shrink-0"
                            title="Mark as Read"
                          >
                            <Check className="w-3 h-3" />
                            <span>Mark Read</span>
                          </button>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">{n.message}</p>
                      <span className="text-[10px] text-slate-400 mt-1 block">{n.time}</span>
                    </div>
                  ))
                )}
              </div>

              <div className="p-2 border-t border-slate-100 text-center">
                <NavLink
                  to="/notifications"
                  onClick={() => setShowNotifications(false)}
                  className="text-xs font-semibold text-amber-600 hover:text-amber-700"
                >
                  View All Notifications →
                </NavLink>
              </div>
            </div>
          )}
        </div>

        {/* User Profile Dropdown */}
        <div className="relative">
          <button
            onClick={() => {
              setShowUserMenu(!showUserMenu);
              setShowNotifications(false);
            }}
            className="flex items-center gap-2 p-1 rounded-lg hover:bg-slate-100 transition-colors"
          >
            {userAvatarUrl ? (
              <img
                src={userAvatarUrl}
                alt={userName}
                className="w-8 h-8 rounded-full object-cover border border-amber-400 shadow-xs"
              />
            ) : (
              <div className="w-8 h-8 rounded-full bg-slate-900 text-amber-400 font-bold text-xs flex items-center justify-center border border-slate-700 shadow-xs">
                {userInitials}
              </div>
            )}
            <div className="hidden md:flex flex-col text-left">
              <span className="text-xs font-bold text-slate-900 leading-tight">{userName}</span>
              <span className="text-[10px] text-slate-500 font-medium truncate max-w-[140px]">
                {roleLabel}
              </span>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 hidden md:block" />
          </button>

          {showUserMenu && (
            <div className="absolute right-0 mt-2 w-64 bg-white rounded-xl shadow-xl border border-slate-200 py-1.5 z-50 animate-in fade-in">
              <div className="px-4 py-2.5 border-b border-slate-100">
                <p className="text-xs font-bold text-slate-900">{userName}</p>
                <p className="text-[11px] text-slate-500 font-mono truncate">{userEmail}</p>
                {userCompany && (
                  <p className="text-[11px] text-slate-500 truncate mt-0.5">{userCompany}</p>
                )}
                <Badge variant="amber" size="sm" className="mt-1.5">
                  {roleLabel}
                </Badge>
              </div>

              <NavLink
                to="/settings"
                onClick={() => setShowUserMenu(false)}
                className="block px-4 py-2 text-xs text-slate-700 hover:bg-slate-50 font-medium"
              >
                Account Settings
              </NavLink>

              <button
                type="button"
                onClick={handleLogout}
                className="w-full text-left px-4 py-2 text-xs text-red-600 hover:bg-red-50 font-semibold border-t border-slate-100 flex items-center gap-2"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
