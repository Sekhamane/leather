import React, { useEffect, useState } from 'react';
import { useApp } from '@/context/AppContext';
import { fetchDailyReports, adminApproveReport, adminRejectReport, createAuditEntry, DailyReport } from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import { Check, X } from 'lucide-react';

const AdminApproveReports: React.FC = () => {
  const { user, profile } = useApp();
  const [reports, setReports] = useState<DailyReport[]>([]);
  const [comments, setComments] = useState<Record<string, string>>({});

  const loadReports = () => fetchDailyReports().then(setReports).catch(console.error);
  useEffect(() => { loadReports(); }, []);

  // Only show supervisor-confirmed reports for admin final approval
  const pending = reports.filter(r => r.status === 'supervisor_confirmed');
  const handled = reports.filter(r => r.status === 'admin_approved' || (r.status === 'rejected' && r.approved_by));

  const workLabel = (r: DailyReport) => {
    if (r.work_type === 'repair') return `🔧 Repair #${r.receipt_number}`;
    if (r.work_type === 'custom_order') return `📦 Order #${r.order_number}`;
    return '🏭 FOR STOCK';
  };

  const handleApprove = async (reportId: string) => {
    try {
      await adminApproveReport(reportId, profile!.full_name, comments[reportId]);
      await createAuditEntry({
        action: 'admin_approved',
        entity_type: 'daily_report',
        entity_id: reportId,
        performed_by: profile!.full_name,
        performed_by_id: user!.id,
        details: `Report final-approved by admin${comments[reportId] ? `: ${comments[reportId]}` : ''}`,
      });
      toast.success('Report approved — work officially recorded, materials deducted');
      loadReports();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const handleReject = async (reportId: string) => {
    const comment = comments[reportId]?.trim();
    if (!comment) { toast.error('Please provide a reason'); return; }
    try {
      await adminRejectReport(reportId, profile!.full_name, comment);
      await createAuditEntry({
        action: 'admin_rejected',
        entity_type: 'daily_report',
        entity_id: reportId,
        performed_by: profile!.full_name,
        performed_by_id: user!.id,
        details: `Report rejected by admin: ${comment}`,
      });
      toast.success('Report rejected');
      loadReports();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-heading font-bold">Final Report Approval</h1>
        <p className="text-muted-foreground text-sm mt-1">{pending.length} supervisor-confirmed reports awaiting your final approval</p>
      </div>

      {pending.length === 0 ? (
        <Card className="glass-card"><CardContent className="p-8 text-center text-muted-foreground">No reports pending final approval</CardContent></Card>
      ) : (
        <div className="space-y-4">
          {pending.map(report => {
            const mats = (report.materials_used as any[]) || [];
            return (
              <Card key={report.id} className="glass-card">
                <CardContent className="p-5">
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <p className="font-medium">{report.employee_name} — {report.date}</p>
                      <p className="text-xs text-muted-foreground">{workLabel(report)} · {report.product_type}</p>
                    </div>
                    <span className="status-approved px-2 py-0.5 rounded text-xs font-medium">Supervisor ✓</span>
                  </div>
                  <p className="text-sm mb-2">{report.task_worked_on}</p>
                  <div className="flex gap-4 text-xs text-muted-foreground mb-1">
                    <span>Qty: {report.quantity_completed}</span>
                    <span>Progress: {report.total_progress}%</span>
                    {report.confirmed_by && <span>Confirmed by: {report.confirmed_by}</span>}
                  </div>
                  {mats.length > 0 && (
                    <p className="text-xs text-muted-foreground mb-1">Materials: {mats.map((m: any) => `${m.name} (${m.quantity} ${m.unit})`).join(', ')}</p>
                  )}
                  {report.supervisor_comment && (
                    <p className="text-xs text-muted-foreground mb-1">Supervisor note: {report.supervisor_comment}</p>
                  )}
                  {report.issues && <p className="text-xs text-destructive mb-3">⚠ {report.issues}</p>}
                  <div className="flex gap-2 items-center mt-3">
                    <Button size="sm" onClick={() => handleApprove(report.id)}>
                      <Check className="w-3 h-3 mr-1" /> Approve (Final)
                    </Button>
                    <Input placeholder="Rejection reason..." className="flex-1 h-8 text-sm" value={comments[report.id] || ''} onChange={e => setComments(prev => ({ ...prev, [report.id]: e.target.value }))} />
                    <Button size="sm" variant="destructive" onClick={() => handleReject(report.id)}>
                      <X className="w-3 h-3 mr-1" /> Reject
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {handled.length > 0 && (
        <Card className="glass-card">
          <CardHeader className="pb-3"><CardTitle className="text-base font-heading">Final Reviewed</CardTitle></CardHeader>
          <CardContent>
            <div className="space-y-2">
              {handled.map(r => (
                <div key={r.id} className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                  <div>
                    <p className="text-sm font-medium">{r.employee_name} — {r.task_worked_on}</p>
                    <p className="text-xs text-muted-foreground">{r.date} · {workLabel(r)}{r.admin_comment ? ` · ${r.admin_comment}` : ''}</p>
                  </div>
                  <span className={`px-2 py-0.5 rounded text-xs font-medium ${r.status === 'admin_approved' ? 'status-approved' : 'status-rejected'}`}>
                    {r.status === 'admin_approved' ? '✅ Approved' : '❌ Rejected'}
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default AdminApproveReports;
