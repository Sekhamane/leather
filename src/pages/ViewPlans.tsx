import React, { useEffect, useState, useMemo } from 'react';
import { fetchWeeklyPlans, WeeklyPlan } from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { User } from 'lucide-react';

const statusLabels: Record<string, { label: string; cls: string }> = {
  assigned: { label: '🟡 Assigned', cls: 'status-pending' },
  accepted: { label: '🟢 Accepted', cls: 'status-approved' },
  in_progress: { label: '🔵 In Progress', cls: 'status-approved' },
  completed: { label: '✅ Completed', cls: 'status-approved' },
  declined: { label: '❌ Declined', cls: 'status-rejected' },
};

const ViewPlans: React.FC = () => {
  const [plans, setPlans] = useState<WeeklyPlan[]>([]);

  useEffect(() => { fetchWeeklyPlans().then(setPlans).catch(console.error); }, []);

  const grouped = useMemo(() => {
    const groups: Record<string, WeeklyPlan[]> = {};
    for (const plan of plans) {
      if (!groups[plan.employee_name]) groups[plan.employee_name] = [];
      groups[plan.employee_name].push(plan);
    }
    return groups;
  }, [plans]);

  const workLabel = (p: WeeklyPlan) => {
    if (p.work_type === 'repair') return `🔧 Repair #${p.receipt_number}`;
    if (p.work_type === 'custom_order') return `📦 Order #${p.order_number}`;
    return '🏭 FOR STOCK';
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-heading font-bold">View Weekly Plans</h1>
        <p className="text-muted-foreground text-sm mt-1">All assigned plans grouped by employee</p>
      </div>

      {Object.keys(grouped).length === 0 ? (
        <Card className="glass-card"><CardContent className="p-8 text-center text-muted-foreground">No plans found</CardContent></Card>
      ) : (
        <div className="space-y-4">
          {Object.entries(grouped).map(([name, empPlans]) => (
            <Card key={name} className="glass-card">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-heading flex items-center gap-2">
                  <User className="w-4 h-4 text-muted-foreground" /> {name}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {empPlans.map(plan => {
                    const st = statusLabels[plan.status] || { label: plan.status, cls: 'status-pending' };
                    return (
                      <div key={plan.id} className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                        <div>
                          <p className="text-sm font-medium">{workLabel(plan)} · {plan.product_type}</p>
                          <p className="text-xs text-muted-foreground">{plan.task_description} · Target: {plan.target_quantity} · Deadline: {plan.deadline}</p>
                        </div>
                        <span className={`px-2 py-0.5 rounded text-xs font-medium ${st.cls}`}>{st.label}</span>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

export default ViewPlans;
