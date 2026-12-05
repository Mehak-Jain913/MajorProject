import React, { useEffect, useState } from 'react';
import { PageHeader } from '../../components/common/PageHeader';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { MOCK_NOTIFICATIONS } from '../../mock/mockData';
import { Bell, Check, Trash2 } from 'lucide-react';
import { useToast } from '../../hooks/useToast';
import { apiClient } from '../../services/api';

export const NotificationsPage = () => {
  const { addToast } = useToast();
  const [notifications, setNotifications] = useState(MOCK_NOTIFICATIONS);

  useEffect(() => {
    let cancelled = false;
    apiClient
      .get('/notifications')
      .then((res) => {
        if (!cancelled && res?.success && Array.isArray(res.data)) {
          setNotifications(res.data);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const handleMarkAllRead = async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    try {
      await apiClient.patch('/notifications/mark-all-read', {});
    } catch {
      // ignore offline error
    }
    addToast({
      title: 'Notifications Updated',
      message: 'All notifications marked as read.',
      type: 'success',
    });
  };

  const handleArchive = async (id) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
    try {
      await apiClient.delete(`/notifications/${encodeURIComponent(id)}`);
    } catch {
      // ignore offline error
    }
  };

  return (
    <div>
      <PageHeader
        title="Notifications Center"
        subtitle="Operational alerts, approval requests, material dispatch updates, and hazard warnings."
        action={
          <Button variant="outline" size="sm" leftIcon={Check} onClick={handleMarkAllRead}>
            Mark All as Read
          </Button>
        }
      />

      <Card header="Recent System Notifications" subtitle="List of real-time site updates">
        <div className="divide-y divide-slate-100">
          {notifications.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-400">No notifications remaining.</p>
          ) : (
            notifications.map((n) => (
              <div key={n.id} className="py-4 flex items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  <div className={`p-2 rounded-lg shrink-0 ${n.type === 'success' ? 'bg-emerald-50 text-emerald-600' : n.type === 'warning' ? 'bg-amber-50 text-amber-600' : 'bg-blue-50 text-blue-600'}`}>
                    <Bell className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h5 className="text-sm font-bold text-slate-900">{n.title}</h5>
                      {!n.read && <Badge variant="amber" size="sm">New</Badge>}
                    </div>
                    <p className="text-xs text-slate-600 mt-0.5">{n.message}</p>
                    <span className="text-[11px] text-slate-400 mt-1 block">{n.time}</span>
                  </div>
                </div>

                <Button variant="ghost" size="sm" iconOnly title="Archive" onClick={() => handleArchive(n.id)}>
                  <Trash2 className="w-3.5 h-3.5 text-slate-400 hover:text-red-500" />
                </Button>
              </div>
            ))
          )}
        </div>
      </Card>
    </div>
  );
};
