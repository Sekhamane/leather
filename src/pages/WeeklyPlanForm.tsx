import React, { useState, useEffect } from 'react';
import { useApp } from '@/context/AppContext';
import { createWeeklyPlan, createAuditEntry, fetchEmployees, MaterialUsage, WorkType, EmployeeProfile } from '@/lib/api';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { Plus, Trash2, Send } from 'lucide-react';

interface WorkItem {
  workType: WorkType | '';
  receiptNumber: string;
  orderNumber: string;
  productType: string;
  taskDescription: string;
  targetQuantity: string;
  deadline: string;
  materials: MaterialUsage[];
}

const emptyWorkItem = (): WorkItem => ({
  workType: '',
  receiptNumber: '',
  orderNumber: '',
  productType: '',
  taskDescription: '',
  targetQuantity: '',
  deadline: '',
  materials: [{ name: '', unit: 'pieces', quantity: 0 }],
});

const WeeklyPlanForm: React.FC = () => {
  const { user, profile } = useApp();
  const [employees, setEmployees] = useState<EmployeeProfile[]>([]);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState('');
  const [items, setItems] = useState<WorkItem[]>([emptyWorkItem()]);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchEmployees().then(setEmployees).catch(console.error);
  }, []);

  const selectedEmployee = employees.find(e => e.user_id === selectedEmployeeId);

  const updateItem = (index: number, updates: Partial<WorkItem>) => {
    setItems(prev => prev.map((item, i) => i === index ? { ...item, ...updates } : item));
  };

  const addItem = () => setItems(prev => [...prev, emptyWorkItem()]);
  const removeItem = (index: number) => setItems(prev => prev.filter((_, i) => i !== index));

  const addMaterial = (itemIndex: number) => {
    setItems(prev => prev.map((item, i) =>
      i === itemIndex ? { ...item, materials: [...item.materials, { name: '', unit: 'pieces', quantity: 0 }] } : item
    ));
  };

  const removeMaterial = (itemIndex: number, matIndex: number) => {
    setItems(prev => prev.map((item, i) =>
      i === itemIndex ? { ...item, materials: item.materials.filter((_, mi) => mi !== matIndex) } : item
    ));
  };

  const updateMaterial = (itemIndex: number, matIndex: number, field: keyof MaterialUsage, value: string | number) => {
    setItems(prev => prev.map((item, i) =>
      i === itemIndex ? {
        ...item,
        materials: item.materials.map((m, mi) => mi === matIndex ? { ...m, [field]: value } : m)
      } : item
    ));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedEmployeeId) { toast.error('Select an employee to assign'); return; }

    for (let idx = 0; idx < items.length; idx++) {
      const item = items[idx];
      const label = `Item ${idx + 1}`;
      if (!item.workType) { toast.error(`${label}: Select a work type`); return; }
      if (item.workType === 'repair' && !item.receiptNumber.trim()) { toast.error(`${label}: Receipt number required`); return; }
      if (item.workType === 'custom_order' && !item.orderNumber.trim()) { toast.error(`${label}: Order number required`); return; }
      if (!item.productType.trim()) { toast.error(`${label}: Product type required`); return; }
      if (!item.taskDescription.trim()) { toast.error(`${label}: Task description required`); return; }
      if (!item.targetQuantity || parseInt(item.targetQuantity) <= 0) { toast.error(`${label}: Valid target quantity required`); return; }
      if (!item.deadline) { toast.error(`${label}: Deadline required`); return; }
    }

    setSubmitting(true);
    try {
      for (const item of items) {
        const result = await createWeeklyPlan({
          employee_id: selectedEmployeeId,
          employee_name: selectedEmployee!.full_name,
          week_start: new Date().toISOString().split('T')[0],
          work_type: item.workType as WorkType,
          receipt_number: item.workType === 'repair' ? item.receiptNumber : undefined,
          order_number: item.workType === 'custom_order' ? item.orderNumber : undefined,
          product_type: item.productType,
          task_description: item.taskDescription,
          target_quantity: parseInt(item.targetQuantity),
          materials_required: item.materials.filter(m => m.name.trim() && m.quantity > 0),
          deadline: item.deadline,
          assigned_by: profile!.full_name,
        });

        await createAuditEntry({
          action: 'assigned',
          entity_type: 'weekly_plan',
          entity_id: result.id,
          performed_by: profile!.full_name,
          performed_by_id: user!.id,
          details: `Plan assigned to ${selectedEmployee!.full_name}: ${item.productType} (${item.workType})`,
        });
      }

      toast.success(`${items.length} plan(s) assigned to ${selectedEmployee!.full_name}`);
      setItems([emptyWorkItem()]);
      setSelectedEmployeeId('');
    } catch (err: any) {
      toast.error(err.message || 'Failed to assign plans');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-heading font-bold">Assign Weekly Plan</h1>
        <p className="text-muted-foreground text-sm mt-1">Create and assign work items to an employee</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Employee Selection */}
        <Card className="glass-card">
          <CardContent className="p-6">
            <div className="space-y-2">
              <Label className="font-medium">Assign To Employee <span className="text-destructive">*</span></Label>
              <Select value={selectedEmployeeId} onValueChange={setSelectedEmployeeId}>
                <SelectTrigger><SelectValue placeholder="Select an employee" /></SelectTrigger>
                <SelectContent>
                  {employees.map(emp => (
                    <SelectItem key={emp.user_id} value={emp.user_id}>👷 {emp.full_name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {employees.length === 0 && (
                <p className="text-xs text-muted-foreground">No employees registered yet</p>
              )}
            </div>
          </CardContent>
        </Card>

        {items.map((item, idx) => (
          <Card key={idx} className="glass-card">
            <CardContent className="p-6 space-y-5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-heading font-bold text-muted-foreground">Work Item {idx + 1}</h3>
                {items.length > 1 && (
                  <Button type="button" variant="ghost" size="sm" onClick={() => removeItem(idx)} className="text-muted-foreground hover:text-destructive">
                    <Trash2 className="w-4 h-4 mr-1" /> Remove
                  </Button>
                )}
              </div>

              <div className="space-y-2">
                <Label className="font-medium">Work Type <span className="text-destructive">*</span></Label>
                <Select value={item.workType} onValueChange={(v) => updateItem(idx, { workType: v as WorkType })}>
                  <SelectTrigger><SelectValue placeholder="Select work type" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="repair">🔧 Repair</SelectItem>
                    <SelectItem value="custom_order">📦 Custom Order</SelectItem>
                    <SelectItem value="stock">🏭 Stock Production (FOR STOCK)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {item.workType === 'repair' && (
                <div className="space-y-2">
                  <Label className="font-medium">Repair Receipt Number <span className="text-destructive">*</span></Label>
                  <Input value={item.receiptNumber} onChange={e => updateItem(idx, { receiptNumber: e.target.value })} placeholder="e.g. RR-2026-0045" />
                </div>
              )}
              {item.workType === 'custom_order' && (
                <div className="space-y-2">
                  <Label className="font-medium">Order/Invoice Number <span className="text-destructive">*</span></Label>
                  <Input value={item.orderNumber} onChange={e => updateItem(idx, { orderNumber: e.target.value })} placeholder="e.g. INV-2026-102" />
                </div>
              )}
              {item.workType === 'stock' && (
                <div className="p-3 rounded-md bg-accent/10 border border-accent/20 text-sm font-medium text-accent-foreground">
                  📋 This task will be marked as <strong>FOR STOCK</strong>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="font-medium">Product Type <span className="text-destructive">*</span></Label>
                  <Input value={item.productType} onChange={e => updateItem(idx, { productType: e.target.value })} placeholder="e.g. Oxford Shoes, Chelsea Boots..." />
                </div>
                <div className="space-y-2">
                  <Label className="font-medium">Target Quantity <span className="text-destructive">*</span></Label>
                  <Input type="number" min="1" value={item.targetQuantity} onChange={e => updateItem(idx, { targetQuantity: e.target.value })} placeholder="e.g. 5" />
                </div>
              </div>

              <div className="space-y-2">
                <Label className="font-medium">Task Description <span className="text-destructive">*</span></Label>
                <Textarea value={item.taskDescription} onChange={e => updateItem(idx, { taskDescription: e.target.value })} placeholder="Describe the work to be done..." rows={3} />
              </div>

              <div className="space-y-2">
                <Label className="font-medium">Deadline <span className="text-destructive">*</span></Label>
                <Input type="date" value={item.deadline} onChange={e => updateItem(idx, { deadline: e.target.value })} />
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Label className="font-medium">Materials Required</Label>
                  <Button type="button" variant="outline" size="sm" onClick={() => addMaterial(idx)}><Plus className="w-3 h-3 mr-1" /> Add</Button>
                </div>
                {item.materials.map((m, mi) => (
                  <div key={mi} className="flex gap-2 items-end">
                    <div className="flex-1">
                      <Input placeholder="Material name" value={m.name} onChange={e => updateMaterial(idx, mi, 'name', e.target.value)} />
                    </div>
                    <Select value={m.unit} onValueChange={v => updateMaterial(idx, mi, 'unit', v)}>
                      <SelectTrigger className="w-24"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="cm">cm</SelectItem>
                        <SelectItem value="pairs">pairs</SelectItem>
                        <SelectItem value="pieces">pieces</SelectItem>
                      </SelectContent>
                    </Select>
                    <Input type="number" className="w-20" placeholder="Qty" value={m.quantity || ''} onChange={e => updateMaterial(idx, mi, 'quantity', parseInt(e.target.value) || 0)} />
                    {item.materials.length > 1 && (
                      <Button type="button" variant="ghost" size="icon" onClick={() => removeMaterial(idx, mi)} className="text-muted-foreground hover:text-destructive">
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        ))}

        <Button type="button" variant="outline" className="w-full border-dashed" onClick={addItem}>
          <Plus className="w-4 h-4 mr-2" /> Add Another Work Item
        </Button>

        <Button type="submit" className="w-full" disabled={submitting || !selectedEmployeeId}>
          <Send className="w-4 h-4 mr-2" />
          {submitting ? 'Assigning...' : `Assign ${items.length} Plan(s) to ${selectedEmployee?.full_name || 'Employee'}`}
        </Button>
      </form>
    </div>
  );
};

export default WeeklyPlanForm;
