import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../../components/common/PageHeader';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { useNotifications } from '../../hooks/useNotifications';
import { Bell, Check, CheckCheck, Trash2, ArrowRight } from 'lucide-react';

export const NotificationsPage = () => {
  const navigate = useNavigate();
  const { notifications, unreadCount, isLoading, markAsRead, markAllAsRead, archiveNotification } =
    useNotifications();
  const [filter, setFilter] = useState('all');

  const visibleNotifications =
    filter === 'unread' ? notifications.filter((n) => !n.read) : notifications;

  return (
    <div>
      <PageHeader
        title="Notifications Center"
        subtitle="Operational alerts, approval requests, inventory warnings, and site activity updates."
        action={
          <Button
            variant="outline"
            size="sm"
            leftIcon={CheckCheck}
            onClick={markAllAsRead}
            isDisabled={unreadCount === 0}
          >
            Mark All as Read
          </Button>
        }
      />

      <div className="flex items-center justify-between mb-4 gap-3 flex-wrap">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setFilter('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              filter === 'all'
                ? 'bg-slate-900 text-white'
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            All ({notifications.length})
          </button>
          <button
            type="button"
            onClick={() => setFilter('unread')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              filter === 'unread'
                ? 'bg-amber-500 text-slate-950 font-bold'
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            Unread ({unreadCount})
          </button>
        </div>
      </div>

      <Card
        header="Workspace Notifications"
        subtitle={
          unreadCount > 0
            ? `You have ${unreadCount} unread notification${unreadCount === 1 ? '' : 's'}.`
            : 'You are all caught up.'
        }
      >
        <div className="divide-y divide-slate-100">
          {isLoading && notifications.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-400">Loading notifications...</p>
          ) : visibleNotifications.length === 0 ? (
            <div className="py-10 text-center space-y-1">
              <Bell className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="text-sm font-semibold text-slate-700">
                {filter === 'unread' ? 'No unread notifications' : 'No notifications yet'}
              </p>
              <p className="text-xs text-slate-400">
                Activity alerts for your projects, materials, procurement, and site operations will appear here.
              </p>
            </div>
          ) : (
            visibleNotifications.map((n) => (
              <div
                key={n.id}
                className={`py-4 px-2 -mx-2 rounded-xl flex flex-col sm:flex-row sm:items-start justify-between gap-4 transition-colors ${
                  !n.read ? 'bg-amber-50/40' : ''
                }`}
              >
                <div className="flex items-start gap-3">
                  <div
                    className={`p-2 rounded-lg shrink-0 ${
                      n.type === 'success'
                        ? 'bg-emerald-50 text-emerald-600'
                        : n.type === 'warning'
                          ? 'bg-amber-50 text-amber-600'
                          : 'bg-blue-50 text-blue-600'
                    }`}
                  >
                    <Bell className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      {!n.read && (
                        <span
                          className="w-2 h-2 rounded-full bg-amber-500 shrink-0"
                          aria-label="Unread"
                        />
                      )}
                      <h5 className={`text-sm font-bold ${!n.read ? 'text-slate-900' : 'text-slate-700'}`}>
                        {n.title}
                      </h5>
                      {!n.read && (
                        <Badge variant="amber" size="sm">
                          Unread
                        </Badge>
                      )}
                    </div>
                    <p className="text-xs text-slate-600 mt-0.5">{n.message}</p>
                    <div className="flex items-center gap-3 mt-1.5">
                      <span className="text-[11px] text-slate-400">{n.time}</span>
                      {n.link && (
                        <button
                          type="button"
                          onClick={() => navigate(n.link)}
                          className="text-[11px] font-semibold text-amber-600 hover:text-amber-700 inline-flex items-center gap-0.5 cursor-pointer"
                        >
                          <span>Open</span>
                          <ArrowRight className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                  {!n.read && (
                    <Button
                      variant="outline"
                      size="sm"
                      leftIcon={Check}
                      onClick={() => markAsRead(n.id)}
                    >
                      Mark as Read
                    </Button>
                  )}
                  <Button
                    variant="ghost"
                    size="sm"
                    iconOnly
                    title="Delete notification"
                    onClick={() => archiveNotification(n.id)}
                  >
                    <Trash2 className="w-3.5 h-3.5 text-slate-400 hover:text-red-500" />
                  </Button>
                </div>
              </div>
            ))
          )}
        </div>
      </Card>
    </div>
  );
};
