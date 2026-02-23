import React, { useState, useEffect } from 'react';
import { useApp } from '@/context/AppContext';
import { createDailyReport, createAuditEntry, fetchWeeklyPlans, MaterialUsage, WorkType, WeeklyPlan } from '@/lib/api';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Slider } from '@/components/ui/slider';
import { toast } from 'sonner';
import { Plus, Trash2 } from 'lucide-react';

const DailyReportForm: React.FC = () => {
  const { user, profile } = useApp();
  const [plans, setPlans] = useState<WeeklyPlan[]>([]);
  const [selectedPlanId, setSelectedPlanId] = useState('');
  const [workType, setWorkType] = useState<WorkType | ''>('');
  const [receiptNumber, setReceiptNumber] = useState('');
  const [orderNumber, setOrderNumber] = useState('');
  const [productType, setProductType] = useState('');
  const [taskWorkedOn, setTaskWorkedOn] = useState('');
  const [quantityCompleted, setQuantityCompleted] = useState('');
  const [totalProgress, setTotalProgress] = useState([0]);
  const [issues, setIssues] = useState('');
  const [materials, setMaterials] = useState<MaterialUsage[]>([{ name: '', unit: 'pieces', quantity: 0 }]);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchWeeklyPlans().then(p => {
      // Only show accepted plans (employee has accepted)
      const accepted = p.filter(plan => plan.status === 'accepted' || plan.status === 'in_progress');
      setPlans(accepted);
    }).catch(console.error);
  }, []);

  const handlePlanSelect = (planId: string) => {
    setSelectedPlanId(planId);
    const plan = plans.find(p => p.id === planId);
    if (plan) {
      setWorkType(plan.work_type);
      setReceiptNumber(plan.receipt_number || '');
      setOrderNumber(plan.order_number || '');
      setProductType(plan.product_type);
      setTaskWorkedOn(plan.task_description);
    }
  };

  const addMaterial = () => setMaterials(prev => [...prev, { name: '', unit: 'pieces', quantity: 0 }]);
  const removeMaterial = (i: number) => setMaterials(prev => prev.filter((_, idx) => idx !== i));
  const updateMaterial = (i: number, field: keyof MaterialUsage, value: string | number) => {
    setMaterials(prev => prev.map((m, idx) => idx === i ? { ...m, [field]: value } : m));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPlanId) { toast.error('Please select a plan to report on'); return; }
    if (!workType) { toast.error('Work type is required'); return; }
    if (!productType.trim()) { toast.error('Product type is required'); return; }
    if (!taskWorkedOn.trim()) { toast.error('Describe the task worked on'); return; }

    setSubmitting(true);
    try {
      const result = await createDailyReport({
        employee_id: user!.id,
        employee_name: profile!.full_name,
        date: new Date().toISOString().split('T')[0],
        work_type: workType,
        receipt_number: workType === 'repair' ? receiptNumber : undefined,
        order_number: workType === 'custom_order' ? orderNumber : undefined,
        product_type: productType,
        task_worked_on: taskWorkedOn,
        quantity_completed: parseInt(quantityCompleted) || 0,
        total_progress: totalProgress[0],
        materials_used: materials.filter(m => m.name.trim() && m.quantity > 0),
        issues,
      });

      await createAuditEntry({
        action: 'submitted',
        entity_type: 'daily_report',
        entity_id: result.id,
        performed_by: profile!.full_name,
        performed_by_id: user!.id,
        details: `Daily report submitted: ${productType} (${workType})`,
      });

      toast.success('Daily report submitted — pending supervisor confirmation');
      setSelectedPlanId(''); setWorkType(''); setReceiptNumber(''); setOrderNumber(''); setProductType('');
      setTaskWorkedOn(''); setQuantityCompleted(''); setTotalProgress([0]); setIssues('');
      setMaterials([{ name: '', unit: 'pieces', quantity: 0 }]);
    } catch (err: any) {
      toast.error(err.message || 'Failed to submit report');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-heading font-bold">Daily Report</h1>
        <p className="text-muted-foreground text-sm mt-1">Select an accepted plan to report progress</p>
      </div>

      <Card className="glass-card">
        <CardContent className="p-6">
          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Plan selector — required */}
            <div className="space-y-2">
              <Label className="font-medium">Report On Plan <span className="text-destructive">*</span></Label>
              <Select value={selectedPlanId} onValueChange={handlePlanSelect}>
                <SelectTrigger><SelectValue placeholder="Select an accepted plan" /></SelectTrigger>
                <SelectContent>
                  {plans.map(plan => (
                    <SelectItem key={plan.id} value={plan.id}>
                      {plan.work_type === 'repair' ? '🔧' : plan.work_type === 'custom_order' ? '📦' : '🏭'}{' '}
                      {plan.product_type} — {plan.task_description.slice(0, 40)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {plans.length === 0 && (
                <p className="text-xs text-muted-foreground">No accepted plans. Accept a plan first.</p>
              )}
            </div>

            {/* Auto-filled fields (read-only) */}
            <div className="space-y-2">
              <Label className="font-medium">Work Type</Label>
              <Input value={workType === 'repair' ? '🔧 Repair' : workType === 'custom_order' ? '📦 Custom Order' : workType === 'stock' ? '🏭 Stock Production' : ''} disabled className="bg-muted" />
            </div>

            {workType === 'repair' && (
              <div className="space-y-2">
                <Label className="font-medium">Receipt Number</Label>
                <Input value={receiptNumber} disabled className="bg-muted" />
              </div>
            )}
            {workType === 'custom_order' && (
              <div className="space-y-2">
                <Label className="font-medium">Order Number</Label>
                <Input value={orderNumber} disabled className="bg-muted" />
              </div>
            )}
            {workType === 'stock' && (
              <div className="p-3 rounded-md bg-accent/10 border border-accent/20 text-sm font-medium">📋 FOR STOCK</div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="font-medium">Product Type</Label>
                <Input value={productType} disabled className="bg-muted" />
              </div>
              <div className="space-y-2">
                <Label className="font-medium">Quantity Completed Today</Label>
                <Input type="number" min="0" value={quantityCompleted} onChange={e => setQuantityCompleted(e.target.value)} placeholder="0" />
              </div>
            </div>

            <div className="space-y-2">
              <Label className="font-medium">Task Worked On <span className="text-destructive">*</span></Label>
              <Textarea value={taskWorkedOn} onChange={e => setTaskWorkedOn(e.target.value)} placeholder="Describe what you worked on today..." rows={3} />
            </div>

            <div className="space-y-2">
              <Label className="font-medium">Total Progress: {totalProgress[0]}%</Label>
              <Slider value={totalProgress} onValueChange={setTotalProgress} max={100} step={5} className="mt-2" />
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label className="font-medium">Materials Used</Label>
                <Button type="button" variant="outline" size="sm" onClick={addMaterial}><Plus className="w-3 h-3 mr-1" /> Add</Button>
              </div>
              {materials.map((m, i) => (
                <div key={i} className="flex gap-2 items-end">
                  <div className="flex-1">
                    <Input placeholder="Material name" value={m.name} onChange={e => updateMaterial(i, 'name', e.target.value)} />
                  </div>
                  <Select value={m.unit} onValueChange={v => updateMaterial(i, 'unit', v)}>
                    <SelectTrigger className="w-24"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="cm">cm</SelectItem>
                      <SelectItem value="pairs">pairs</SelectItem>
                      <SelectItem value="pieces">pieces</SelectItem>
                    </SelectContent>
                  </Select>
                  <Input type="number" className="w-20" placeholder="Qty" value={m.quantity || ''} onChange={e => updateMaterial(i, 'quantity', parseInt(e.target.value) || 0)} />
                  {materials.length > 1 && (
                    <Button type="button" variant="ghost" size="icon" onClick={() => removeMaterial(i)} className="text-muted-foreground hover:text-destructive">
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  )}
                </div>
              ))}
            </div>

            <div className="space-y-2">
              <Label className="font-medium">Issues Encountered</Label>
              <Textarea value={issues} onChange={e => setIssues(e.target.value)} placeholder="Any problems or blockers..." rows={2} />
            </div>

            <Button type="submit" className="w-full" disabled={!selectedPlanId || submitting}>
              {submitting ? 'Submitting...' : 'Submit Daily Report'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};

export default DailyReportForm;
