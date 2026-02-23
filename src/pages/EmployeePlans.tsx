import React, { useEffect, useState } from 'react';
import { useApp } from '@/context/AppContext';
import { fetchWeeklyPlans, acceptWeeklyPlan, createAuditEntry, WeeklyPlan } from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { Check, Clock, CheckCircle, XCircle } from 'lucide-react';

const StatusBadge: React.FC<{ status: string }> = ({ status }) => {
  const styles: Record<string, string> = {
    assigned: 'status-pending',
    accepted: 'status-approved',
    in_progress: 'status-approved',
    completed: 'status-approved',
    declined: 'status-rejected',
    pending: 'status-pending',
    approved: 'status-approved',
  };
  const labels: Record<string, string> = {
    assigned: '🟡 Assigned',
    accepted: '🟢 Accepted',
    in_progress: '🔵 In Progress',
    completed: '✅ Completed',
    declined: '❌ Declined',
  };
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${styles[status] || 'status-pending'}`}>
      {labels[status] || status}
    </span>
  );
};

const EmployeePlans: React.FC = () => {
  const { user, profile } = useApp();
  const [plans, setPlans] = useState<WeeklyPlan[]>([]);
  const [accepting, setAccepting] = useState<string | null>(null);

  const loadPlans = () => fetchWeeklyPlans().then(setPlans).catch(console.error);
  useEffect(() => { loadPlans(); }, []);

  const assigned = plans.filter(p => p.status === 'assigned');
  const others = plans.filter(p => p.status !== 'assigned');

  const workLabel = (p: WeeklyPlan) => {
    if (p.work_type === 'repair') return `🔧 Repair #${p.receipt_number}`;
    if (p.work_type === 'custom_order') return `📦 Order #${p.order_number}`;
    return '🏭 FOR STOCK';
  };

  const handleAccept = async (plan: WeeklyPlan) => {
    setAccepting(plan.id);
    try {
      await acceptWeeklyPlan(plan.id);
      await createAuditEntry({
        action: 'accepted',
        entity_type: 'weekly_plan',
        entity_id: plan.id,
        performed_by: profile!.full_name,
        performed_by_id: user!.id,
        details: `Plan accepted: ${plan.product_type} (${plan.work_type})`,
      });
      toast.success('Plan accepted');
      loadPlans();
    } catch (err: any) {
      toast.error(err.message || 'Failed to accept plan');
    } finally {
      setAccepting(null);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-heading font-bold">My Weekly Plans</h1>
        <p className="text-muted-foreground text-sm mt-1">
          {assigned.length > 0 ? `${assigned.length} plan(s) awaiting your acceptance` : 'All plans accepted'}
        </p>
      </div>

      {/* Assigned — needs acceptance */}
      {assigned.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-lg font-heading font-semibold flex items-center gap-2">
            <Clock className="w-4 h-4 text-warning" /> Awaiting Acceptance
          </h2>
          {assigned.map(plan => (
            <Card key={plan.id} className="glass-card border-l-4 border-l-warning">
              <CardContent className="p-5 space-y-3">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="font-medium">{workLabel(plan)} · <span className="text-foreground">{plan.product_type}</span></p>
                    <p className="text-sm text-muted-foreground mt-1">{plan.task_description}</p>
                  </div>
                  <StatusBadge status={plan.status} />
                </div>
                <div className="flex gap-4 text-xs text-muted-foreground">
                  <span>Target: {plan.target_quantity}</span>
                  <span>Deadline: {plan.deadline}</span>
                  {plan.assigned_by && <span>Assigned by: {plan.assigned_by}</span>}
                </div>
                {(plan.materials_required as any[])?.length > 0 && (
                  <p className="text-xs text-muted-foreground">
                    Materials: {(plan.materials_required as any[]).map((m: any) => `${m.name} (${m.quantity} ${m.unit})`).join(', ')}
                  </p>
                )}
                <Button
                  onClick={() => handleAccept(plan)}
                  disabled={accepting === plan.id}
                  className="w-full"
                >
                  <Check className="w-4 h-4 mr-2" />
                  {accepting === plan.id ? 'Accepting...' : 'Accept Plan'}
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Accepted & other statuses */}
      {others.length > 0 && (
        <Card className="glass-card">
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-heading">My Plans</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {others.map(plan => (
                <div key={plan.id} className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                  <div>
                    <p className="text-sm font-medium">{plan.task_description}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {workLabel(plan)} · {plan.product_type} · Target: {plan.target_quantity}
                      {plan.decline_reason && <span className="text-destructive"> · Reason: {plan.decline_reason}</span>}
                    </p>
                  </div>
                  <StatusBadge status={plan.status} />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {plans.length === 0 && (
        <Card className="glass-card">
          <CardContent className="p-8 text-center text-muted-foreground">No plans assigned to you yet.</CardContent>
        </Card>
      )}
    </div>
  );
};

export default EmployeePlans;
