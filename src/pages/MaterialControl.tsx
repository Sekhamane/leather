import React, { useEffect, useState } from 'react';
import { fetchDailyReports, DailyReport } from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ScrollText } from 'lucide-react';

const MaterialControl: React.FC = () => {
  const [reports, setReports] = useState<DailyReport[]>([]);

  useEffect(() => {
    fetchDailyReports().then(setReports).catch(console.error);
  }, []);

  // ONLY count admin-approved reports for material deduction
  const approvedReports = reports.filter(r => r.status === 'admin_approved');

  const byEmployee: Record<string, Record<string, number>> = {};
  approvedReports.forEach(r => {
    if (!byEmployee[r.employee_name]) byEmployee[r.employee_name] = {};
    ((r.materials_used as any[]) || []).forEach((m: any) => {
      byEmployee[r.employee_name][m.name] = (byEmployee[r.employee_name][m.name] || 0) + m.quantity;
    });
  });

  const byWorkType: Record<string, Record<string, number>> = { repair: {}, custom_order: {}, stock: {} };
  approvedReports.forEach(r => {
    ((r.materials_used as any[]) || []).forEach((m: any) => {
      byWorkType[r.work_type][m.name] = (byWorkType[r.work_type][m.name] || 0) + m.quantity;
    });
  });

  const workTypeLabels: Record<string, string> = { repair: '🔧 Repairs', custom_order: '📦 Custom Orders', stock: '🏭 Stock Production' };

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-heading font-bold">Material Control</h1>
        <p className="text-muted-foreground text-sm mt-1">Material deducted only from <strong>admin-approved</strong> reports</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {Object.entries(byEmployee).map(([emp, mats]) => (
          <Card key={emp} className="glass-card">
            <CardHeader className="pb-3"><CardTitle className="text-sm font-heading">{emp}</CardTitle></CardHeader>
            <CardContent>
              <div className="space-y-2">
                {Object.entries(mats).map(([mat, qty]) => (
                  <div key={mat} className="flex justify-between text-sm"><span>{mat}</span><span className="font-bold">{qty}</span></div>
                ))}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {Object.entries(byEmployee).length === 0 && (
        <Card className="glass-card"><CardContent className="p-8 text-center text-muted-foreground">No admin-approved material usage yet</CardContent></Card>
      )}

      <h2 className="text-lg font-heading font-bold mt-8">Usage by Work Type</h2>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {Object.entries(byWorkType).map(([type, mats]) => (
          <Card key={type} className="glass-card">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-heading flex items-center gap-2"><ScrollText className="w-4 h-4" /> {workTypeLabels[type]}</CardTitle>
            </CardHeader>
            <CardContent>
              {Object.entries(mats).length === 0 ? (
                <p className="text-xs text-muted-foreground">No usage recorded</p>
              ) : (
                <div className="space-y-2">
                  {Object.entries(mats).map(([mat, qty]) => (
                    <div key={mat} className="flex justify-between text-sm"><span>{mat}</span><span className="font-bold">{qty}</span></div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
};

export default MaterialControl;
