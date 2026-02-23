import React, { useEffect, useState } from 'react';
import { useApp } from '@/context/AppContext';
import { fetchWeeklyPlans, fetchDailyReports, WeeklyPlan, DailyReport } from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ClipboardList, FileText, CheckCircle, Clock, AlertTriangle } from 'lucide-react';
import ReportStatusTimeline from '@/components/ReportStatusTimeline';

const EmployeeDashboard: React.FC = () => {
  const { profile } = useApp();
  const [plans, setPlans] = useState<WeeklyPlan[]>([]);
  const [reports, setReports] = useState<DailyReport[]>([]);

  useEffect(() => {
    fetchWeeklyPlans().then(setPlans).catch(console.error);
    fetchDailyReports().then(setReports).catch(console.error);
  }, []);

  const assignedPlans = plans.filter(p => p.status === 'assigned').length;
  const acceptedPlans = plans.filter(p => p.status === 'accepted' || p.status === 'in_progress').length;
  const pendingReports = reports.filter(r => r.status === 'pending').length;
  const approvedReports = reports.filter(r => r.status === 'admin_approved').length;
  const rejectedReports = reports.filter(r => r.status === 'rejected').length;

  const stats = [
    { label: 'Plans to Accept', value: assignedPlans, icon: Clock, color: 'text-warning' },
    { label: 'Active Plans', value: acceptedPlans, icon: ClipboardList, color: 'text-primary' },
    { label: 'Pending Reports', value: pendingReports, icon: FileText, color: 'text-warning' },
    { label: 'Approved Reports', value: approvedReports, icon: CheckCircle, color: 'text-success' },
    { label: 'Rejected', value: rejectedReports, icon: AlertTriangle, color: 'text-destructive' },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-heading font-bold">Welcome, {profile?.full_name}</h1>
        <p className="text-muted-foreground text-sm mt-1">Your production overview</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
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

      {/* Recent reports with status */}
      <Card className="glass-card">
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-heading">Recent Report Status</CardTitle>
        </CardHeader>
        <CardContent>
          {reports.length === 0 ? (
            <p className="text-sm text-muted-foreground">No reports submitted yet.</p>
          ) : (
            <div className="space-y-2">
              {reports.slice(0, 8).map(r => (
                <div key={r.id} className="p-4 rounded-lg bg-muted/50 space-y-2">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-medium">{r.product_type} — {r.task_worked_on.slice(0, 50)}</p>
                    <p className="text-xs text-muted-foreground">{r.date} · Qty: {r.quantity_completed}</p>
                  </div>
                  <ReportStatusTimeline report={r} />
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default EmployeeDashboard;
