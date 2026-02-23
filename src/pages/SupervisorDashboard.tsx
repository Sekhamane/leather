import React, { useEffect, useState } from 'react';
import { useApp } from '@/context/AppContext';
import { fetchDailyReports, fetchWeeklyPlans, DailyReport, WeeklyPlan } from '@/lib/api';
import { Card, CardContent } from '@/components/ui/card';
import { FileText, CheckCircle, Clock, AlertTriangle } from 'lucide-react';

const SupervisorDashboard: React.FC = () => {
  const { profile } = useApp();
  const [reports, setReports] = useState<DailyReport[]>([]);
  const [plans, setPlans] = useState<WeeklyPlan[]>([]);

  useEffect(() => {
    fetchDailyReports().then(setReports).catch(console.error);
    fetchWeeklyPlans().then(setPlans).catch(console.error);
  }, []);

  const pendingReports = reports.filter(r => r.status === 'pending').length;
  const confirmedReports = reports.filter(r => r.status === 'supervisor_confirmed').length;
  const rejectedReports = reports.filter(r => r.status === 'rejected').length;
  const activePlans = plans.filter(p => p.status === 'accepted' || p.status === 'in_progress').length;

  const stats = [
    { label: 'Pending Reports', value: pendingReports, icon: Clock, color: 'text-warning' },
    { label: 'Confirmed', value: confirmedReports, icon: CheckCircle, color: 'text-success' },
    { label: 'Rejected', value: rejectedReports, icon: AlertTriangle, color: 'text-destructive' },
    { label: 'Active Plans', value: activePlans, icon: FileText, color: 'text-primary' },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-heading font-bold">Welcome, {profile?.full_name}</h1>
        <p className="text-muted-foreground text-sm mt-1">Supervisor overview — confirm employee reports</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {stats.map(s => (
          <Card key={s.label} className="glass-card">
            <CardContent className="p-4 flex items-center gap-3">
              <div className={`p-2 rounded-lg bg-muted ${s.color}`}>
                <s.icon className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xl font-bold">{s.value}</p>
                <p className="text-xs text-muted-foreground">{s.label}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Recent pending reports */}
      <Card className="glass-card">
        <CardContent className="p-5">
          <h2 className="font-heading font-semibold mb-3">Recent Pending Reports</h2>
          {reports.filter(r => r.status === 'pending').length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-4">No reports pending your confirmation</p>
          ) : (
            <div className="space-y-2">
              {reports.filter(r => r.status === 'pending').slice(0, 5).map(r => (
                <div key={r.id} className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                  <div>
                    <p className="text-sm font-medium">{r.employee_name} — {r.product_type}</p>
                    <p className="text-xs text-muted-foreground">{r.date} · Qty: {r.quantity_completed}</p>
                  </div>
                  <span className="status-pending px-2 py-0.5 rounded text-xs font-medium">Pending</span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default SupervisorDashboard;
