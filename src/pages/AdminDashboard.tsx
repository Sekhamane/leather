import React, { useEffect, useState } from 'react';
import { format } from 'date-fns';
import { fetchWeeklyPlans, fetchDailyReports, WeeklyPlan, DailyReport, MaterialUsage } from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Separator } from '@/components/ui/separator';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import { ClipboardList, FileText, Hammer, ShoppingBag, Users, ScrollText, CheckCircle, Shield, Search, Package, CalendarDays, User, Hash, MessageSquare, Download, CalendarIcon } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

const CHART_COLORS = [
  'hsl(28, 65%, 35%)',
  'hsl(38, 80%, 50%)',
  'hsl(145, 60%, 40%)',
  'hsl(210, 60%, 50%)',
  'hsl(0, 65%, 50%)',
  'hsl(25, 20%, 18%)',
];

const planStatusLabel = (s: string) => {
  const map: Record<string, { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline' }> = {
    assigned: { label: 'Assigned', variant: 'outline' },
    accepted: { label: 'Accepted', variant: 'secondary' },
    in_progress: { label: 'In Progress', variant: 'default' },
    completed: { label: 'Completed', variant: 'default' },
    declined: { label: 'Declined', variant: 'destructive' },
  };
  return map[s] || { label: s, variant: 'outline' as const };
};

const reportStatusLabel = (s: string) => {
  const map: Record<string, { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline' }> = {
    pending: { label: 'Pending', variant: 'outline' },
    supervisor_confirmed: { label: 'Supervisor Confirmed', variant: 'secondary' },
    admin_approved: { label: 'Admin Approved', variant: 'default' },
    rejected: { label: 'Rejected', variant: 'destructive' },
    closed: { label: 'Closed', variant: 'default' },
  };
  return map[s] || { label: s, variant: 'outline' as const };
};

const AdminDashboard: React.FC = () => {
  const [plans, setPlans] = useState<WeeklyPlan[]>([]);
  const [reports, setReports] = useState<DailyReport[]>([]);
  const [planSearch, setPlanSearch] = useState('');
  const [planStatusFilter, setPlanStatusFilter] = useState('all');
  const [planDateFrom, setPlanDateFrom] = useState<Date | undefined>();
  const [planDateTo, setPlanDateTo] = useState<Date | undefined>();
  const [reportSearch, setReportSearch] = useState('');
  const [reportStatusFilter, setReportStatusFilter] = useState('all');
  const [reportDateFrom, setReportDateFrom] = useState<Date | undefined>();
  const [reportDateTo, setReportDateTo] = useState<Date | undefined>();
  const [selectedPlan, setSelectedPlan] = useState<WeeklyPlan | null>(null);
  const [selectedReport, setSelectedReport] = useState<DailyReport | null>(null);

  useEffect(() => {
    fetchWeeklyPlans().then(setPlans).catch(console.error);
    fetchDailyReports().then(setReports).catch(console.error);
  }, []);

  const assignedPlans = plans.filter(p => p.status === 'assigned').length;
  const acceptedPlans = plans.filter(p => p.status === 'accepted' || p.status === 'in_progress').length;
  const awaitingApproval = reports.filter(r => r.status === 'supervisor_confirmed').length;
  const adminApproved = reports.filter(r => r.status === 'admin_approved').length;

  const approvedReports = reports.filter(r => r.status === 'admin_approved');
  const repairs = approvedReports.filter(r => r.work_type === 'repair').length;
  const customs = approvedReports.filter(r => r.work_type === 'custom_order').length;
  const stock = approvedReports.filter(r => r.work_type === 'stock').length;

  const workTypeData = [
    { name: 'Repair', value: repairs },
    { name: 'Custom Order', value: customs },
    { name: 'Stock', value: stock },
  ].filter(d => d.value > 0);

  const empProduction: Record<string, number> = {};
  approvedReports.forEach(r => { empProduction[r.employee_name] = (empProduction[r.employee_name] || 0) + r.quantity_completed; });
  const empBarData = Object.entries(empProduction).map(([name, units]) => ({ name, units }));

  const materialTotals: Record<string, number> = {};
  approvedReports.forEach(r => (r.materials_used as any[])?.forEach((m: any) => { materialTotals[m.name] = (materialTotals[m.name] || 0) + m.quantity; }));
  const materialBarData = Object.entries(materialTotals).map(([name, qty]) => ({ name, qty }));

  const productCounts: Record<string, number> = {};
  approvedReports.forEach(r => { productCounts[r.product_type] = (productCounts[r.product_type] || 0) + r.quantity_completed; });
  const productData = Object.entries(productCounts).map(([name, value]) => ({ name, value }));

  const stats = [
    { label: 'Assigned Plans', value: assignedPlans, icon: ClipboardList, color: 'text-warning' },
    { label: 'Active Plans', value: acceptedPlans, icon: FileText, color: 'text-primary' },
    { label: 'Awaiting Approval', value: awaitingApproval, icon: Shield, color: 'text-warning' },
    { label: 'Approved Reports', value: adminApproved, icon: CheckCircle, color: 'text-success' },
    { label: 'Repairs', value: repairs, icon: Hammer, color: 'text-primary' },
    { label: 'Custom Orders', value: customs, icon: ShoppingBag, color: 'text-info' },
  ];

  // Filtered plans
  const filteredPlans = plans.filter(p => {
    const matchesSearch = !planSearch || p.employee_name.toLowerCase().includes(planSearch.toLowerCase()) || p.product_type.toLowerCase().includes(planSearch.toLowerCase()) || p.task_description.toLowerCase().includes(planSearch.toLowerCase());
    const matchesStatus = planStatusFilter === 'all' || p.status === planStatusFilter;
    const d = p.deadline;
    const matchesFrom = !planDateFrom || d >= format(planDateFrom, 'yyyy-MM-dd');
    const matchesTo = !planDateTo || d <= format(planDateTo, 'yyyy-MM-dd');
    return matchesSearch && matchesStatus && matchesFrom && matchesTo;
  });

  // Filtered reports
  const filteredReports = reports.filter(r => {
    const matchesSearch = !reportSearch || r.employee_name.toLowerCase().includes(reportSearch.toLowerCase()) || r.product_type.toLowerCase().includes(reportSearch.toLowerCase()) || r.task_worked_on.toLowerCase().includes(reportSearch.toLowerCase());
    const matchesStatus = reportStatusFilter === 'all' || r.status === reportStatusFilter;
    const d = r.date;
    const matchesFrom = !reportDateFrom || d >= format(reportDateFrom, 'yyyy-MM-dd');
    const matchesTo = !reportDateTo || d <= format(reportDateTo, 'yyyy-MM-dd');
    return matchesSearch && matchesStatus && matchesFrom && matchesTo;
  });

  const exportPlansPdf = () => {
    const doc = new jsPDF({ orientation: 'landscape' });
    doc.setFontSize(16);
    doc.text('Employee Work Plans', 14, 18);
    doc.setFontSize(9);
    doc.text(`Generated: ${new Date().toLocaleString()}`, 14, 24);
    autoTable(doc, {
      startY: 30,
      head: [['Employee', 'Product', 'Task', 'Work Type', 'Target Qty', 'Deadline', 'Status']],
      body: filteredPlans.map(p => [
        p.employee_name, p.product_type, p.task_description.slice(0, 60),
        p.work_type.replace('_', ' '), String(p.target_quantity), p.deadline, planStatusLabel(p.status).label,
      ]),
      styles: { fontSize: 8 },
      headStyles: { fillColor: [40, 40, 40] },
    });
    doc.save('work-plans.pdf');
  };

  const exportReportsPdf = () => {
    const doc = new jsPDF({ orientation: 'landscape' });
    doc.setFontSize(16);
    doc.text('Employee Daily Reports', 14, 18);
    doc.setFontSize(9);
    doc.text(`Generated: ${new Date().toLocaleString()}`, 14, 24);
    autoTable(doc, {
      startY: 30,
      head: [['Employee', 'Date', 'Product', 'Task', 'Work Type', 'Qty', 'Progress', 'Status']],
      body: filteredReports.map(r => [
        r.employee_name, r.date, r.product_type, r.task_worked_on.slice(0, 50),
        r.work_type.replace('_', ' '), String(r.quantity_completed), `${r.total_progress}%`, reportStatusLabel(r.status).label,
      ]),
      styles: { fontSize: 8 },
      headStyles: { fillColor: [40, 40, 40] },
    });
    doc.save('daily-reports.pdf');
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-heading font-bold">Admin Dashboard</h1>
        <p className="text-muted-foreground text-sm mt-1">Production overview — only admin-approved data counts</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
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

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="glass-card">
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-heading">Work Type Distribution (Approved)</CardTitle>
          </CardHeader>
          <CardContent>
            {workTypeData.length === 0 ? (
              <p className="text-sm text-muted-foreground py-8 text-center">No approved data yet</p>
            ) : (
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie data={workTypeData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}>
                    {workTypeData.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card className="glass-card">
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-heading flex items-center gap-2"><Users className="w-4 h-4" /> Production by Employee</CardTitle>
          </CardHeader>
          <CardContent>
            {empBarData.length === 0 ? (
              <p className="text-sm text-muted-foreground py-8 text-center">No approved data yet</p>
            ) : (
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={empBarData}>
                  <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="units" fill="hsl(28, 65%, 35%)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card className="glass-card">
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-heading">Production by Product Type</CardTitle>
          </CardHeader>
          <CardContent>
            {productData.length === 0 ? (
              <p className="text-sm text-muted-foreground py-8 text-center">No approved data yet</p>
            ) : (
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={productData} layout="vertical">
                  <XAxis type="number" tick={{ fontSize: 12 }} />
                  <YAxis type="category" dataKey="name" tick={{ fontSize: 11 }} width={100} />
                  <Tooltip />
                  <Bar dataKey="value" fill="hsl(38, 80%, 50%)" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card className="glass-card">
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-heading flex items-center gap-2"><ScrollText className="w-4 h-4" /> Material Usage (Approved Only)</CardTitle>
          </CardHeader>
          <CardContent>
            {materialBarData.length === 0 ? (
              <p className="text-sm text-muted-foreground py-8 text-center">No approved data yet</p>
            ) : (
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={materialBarData}>
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="qty" fill="hsl(145, 60%, 40%)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      {/* All Employee Weekly Plans */}
      <Card className="glass-card">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base font-heading flex items-center gap-2">
              <ClipboardList className="w-4 h-4" /> All Employee Work Plans
            </CardTitle>
            <Button variant="outline" size="sm" onClick={exportPlansPdf} className="gap-1.5">
              <Download className="w-3.5 h-3.5" /> Export PDF
            </Button>
          </div>
          <div className="flex flex-col gap-2 mt-2">
            <div className="flex flex-col sm:flex-row gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input placeholder="Search by employee, product, task..." value={planSearch} onChange={e => setPlanSearch(e.target.value)} className="pl-8" />
              </div>
              <Select value={planStatusFilter} onValueChange={setPlanStatusFilter}>
                <SelectTrigger className="w-full sm:w-[160px]"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="assigned">Assigned</SelectItem>
                  <SelectItem value="accepted">Accepted</SelectItem>
                  <SelectItem value="in_progress">In Progress</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                  <SelectItem value="declined">Declined</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-wrap gap-2 items-center">
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" size="sm" className={cn("gap-1.5 text-xs", !planDateFrom && "text-muted-foreground")}>
                    <CalendarIcon className="w-3.5 h-3.5" />
                    {planDateFrom ? format(planDateFrom, 'PP') : 'From date'}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar mode="single" selected={planDateFrom} onSelect={setPlanDateFrom} initialFocus className={cn("p-3 pointer-events-auto")} />
                </PopoverContent>
              </Popover>
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" size="sm" className={cn("gap-1.5 text-xs", !planDateTo && "text-muted-foreground")}>
                    <CalendarIcon className="w-3.5 h-3.5" />
                    {planDateTo ? format(planDateTo, 'PP') : 'To date'}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar mode="single" selected={planDateTo} onSelect={setPlanDateTo} initialFocus className={cn("p-3 pointer-events-auto")} />
                </PopoverContent>
              </Popover>
              {(planDateFrom || planDateTo) && (
                <Button variant="ghost" size="sm" className="text-xs h-8" onClick={() => { setPlanDateFrom(undefined); setPlanDateTo(undefined); }}>
                  Clear dates
                </Button>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Employee</TableHead>
                  <TableHead>Product</TableHead>
                  <TableHead>Task</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead className="text-center">Target</TableHead>
                  <TableHead>Deadline</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredPlans.length === 0 ? (
                  <TableRow><TableCell colSpan={7} className="text-center text-muted-foreground py-6">No plans found</TableCell></TableRow>
                ) : filteredPlans.map(p => {
                  const st = planStatusLabel(p.status);
                  return (
                    <TableRow key={p.id} className="cursor-pointer" onClick={() => setSelectedPlan(p)}>
                      <TableCell className="font-medium">{p.employee_name}</TableCell>
                      <TableCell>{p.product_type}</TableCell>
                      <TableCell className="max-w-[200px] truncate">{p.task_description}</TableCell>
                      <TableCell className="capitalize">{p.work_type.replace('_', ' ')}</TableCell>
                      <TableCell className="text-center">{p.target_quantity}</TableCell>
                      <TableCell>{p.deadline}</TableCell>
                      <TableCell><Badge variant={st.variant}>{st.label}</Badge></TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* All Employee Daily Reports */}
      <Card className="glass-card">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base font-heading flex items-center gap-2">
              <FileText className="w-4 h-4" /> All Employee Daily Reports
            </CardTitle>
            <Button variant="outline" size="sm" onClick={exportReportsPdf} className="gap-1.5">
              <Download className="w-3.5 h-3.5" /> Export PDF
            </Button>
          </div>
          <div className="flex flex-col gap-2 mt-2">
            <div className="flex flex-col sm:flex-row gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input placeholder="Search by employee, product, task..." value={reportSearch} onChange={e => setReportSearch(e.target.value)} className="pl-8" />
              </div>
              <Select value={reportStatusFilter} onValueChange={setReportStatusFilter}>
                <SelectTrigger className="w-full sm:w-[160px]"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="supervisor_confirmed">Confirmed</SelectItem>
                  <SelectItem value="admin_approved">Approved</SelectItem>
                  <SelectItem value="rejected">Rejected</SelectItem>
                  <SelectItem value="closed">Closed</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-wrap gap-2 items-center">
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" size="sm" className={cn("gap-1.5 text-xs", !reportDateFrom && "text-muted-foreground")}>
                    <CalendarIcon className="w-3.5 h-3.5" />
                    {reportDateFrom ? format(reportDateFrom, 'PP') : 'From date'}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar mode="single" selected={reportDateFrom} onSelect={setReportDateFrom} initialFocus className={cn("p-3 pointer-events-auto")} />
                </PopoverContent>
              </Popover>
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" size="sm" className={cn("gap-1.5 text-xs", !reportDateTo && "text-muted-foreground")}>
                    <CalendarIcon className="w-3.5 h-3.5" />
                    {reportDateTo ? format(reportDateTo, 'PP') : 'To date'}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar mode="single" selected={reportDateTo} onSelect={setReportDateTo} initialFocus className={cn("p-3 pointer-events-auto")} />
                </PopoverContent>
              </Popover>
              {(reportDateFrom || reportDateTo) && (
                <Button variant="ghost" size="sm" className="text-xs h-8" onClick={() => { setReportDateFrom(undefined); setReportDateTo(undefined); }}>
                  Clear dates
                </Button>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Employee</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Product</TableHead>
                  <TableHead>Task</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead className="text-center">Qty</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredReports.length === 0 ? (
                  <TableRow><TableCell colSpan={7} className="text-center text-muted-foreground py-6">No reports found</TableCell></TableRow>
                ) : filteredReports.map(r => {
                  const st = reportStatusLabel(r.status);
                  return (
                    <TableRow key={r.id} className="cursor-pointer" onClick={() => setSelectedReport(r)}>
                      <TableCell className="font-medium">{r.employee_name}</TableCell>
                      <TableCell>{r.date}</TableCell>
                      <TableCell>{r.product_type}</TableCell>
                      <TableCell className="max-w-[200px] truncate">{r.task_worked_on}</TableCell>
                      <TableCell className="capitalize">{r.work_type.replace('_', ' ')}</TableCell>
                      <TableCell className="text-center">{r.quantity_completed}</TableCell>
                      <TableCell><Badge variant={st.variant}>{st.label}</Badge></TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Plan Detail Dialog */}
      <Dialog open={!!selectedPlan} onOpenChange={(open) => !open && setSelectedPlan(null)}>
        <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
          {selectedPlan && (() => {
            const p = selectedPlan;
            const st = planStatusLabel(p.status);
            const materials = (p.materials_required || []) as MaterialUsage[];
            return (
              <>
                <DialogHeader>
                  <DialogTitle className="font-heading text-lg">Work Plan Details</DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <Badge variant={st.variant} className="text-sm">{st.label}</Badge>
                    <span className="text-xs text-muted-foreground">Created {new Date(p.created_at).toLocaleDateString()}</span>
                  </div>

                  <Separator />

                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div className="flex items-center gap-2"><User className="w-3.5 h-3.5 text-muted-foreground" /><span className="text-muted-foreground">Employee</span></div>
                    <div className="font-medium">{p.employee_name}</div>

                    <div className="flex items-center gap-2"><Package className="w-3.5 h-3.5 text-muted-foreground" /><span className="text-muted-foreground">Product</span></div>
                    <div className="font-medium">{p.product_type}</div>

                    <div className="flex items-center gap-2"><Hammer className="w-3.5 h-3.5 text-muted-foreground" /><span className="text-muted-foreground">Work Type</span></div>
                    <div className="font-medium capitalize">{p.work_type.replace('_', ' ')}</div>

                    <div className="flex items-center gap-2"><Hash className="w-3.5 h-3.5 text-muted-foreground" /><span className="text-muted-foreground">Target Qty</span></div>
                    <div className="font-medium">{p.target_quantity}</div>

                    <div className="flex items-center gap-2"><CalendarDays className="w-3.5 h-3.5 text-muted-foreground" /><span className="text-muted-foreground">Deadline</span></div>
                    <div className="font-medium">{p.deadline}</div>

                    {p.receipt_number && (<>
                      <div className="text-muted-foreground">Receipt #</div>
                      <div className="font-medium">{p.receipt_number}</div>
                    </>)}
                    {p.order_number && (<>
                      <div className="text-muted-foreground">Order #</div>
                      <div className="font-medium">{p.order_number}</div>
                    </>)}
                  </div>

                  <Separator />

                  <div>
                    <p className="text-sm font-medium mb-1">Task Description</p>
                    <p className="text-sm text-muted-foreground whitespace-pre-wrap">{p.task_description}</p>
                  </div>

                  {materials.length > 0 && (
                    <>
                      <Separator />
                      <div>
                        <p className="text-sm font-medium mb-2">Materials Required</p>
                        <div className="space-y-1">
                          {materials.map((m, i) => (
                            <div key={i} className="flex justify-between text-sm bg-muted/50 rounded px-3 py-1.5">
                              <span>{m.name}</span>
                              <span className="text-muted-foreground">{m.quantity} {m.unit}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </>
                  )}

                  <Separator />

                  <div>
                    <p className="text-sm font-medium mb-2">Approval History</p>
                    <div className="space-y-2 text-sm">
                      {p.assigned_by && (
                        <div className="flex items-start gap-2">
                          <div className="w-2 h-2 rounded-full bg-primary mt-1.5 shrink-0" />
                          <span>Assigned by <span className="font-medium">{p.assigned_by}</span></span>
                        </div>
                      )}
                      {p.accepted_at && (
                        <div className="flex items-start gap-2">
                          <div className="w-2 h-2 rounded-full bg-success mt-1.5 shrink-0" />
                          <span>Accepted on <span className="font-medium">{new Date(p.accepted_at).toLocaleString()}</span></span>
                        </div>
                      )}
                      {p.approved_by && (
                        <div className="flex items-start gap-2">
                          <div className="w-2 h-2 rounded-full bg-success mt-1.5 shrink-0" />
                          <span>Approved by <span className="font-medium">{p.approved_by}</span></span>
                        </div>
                      )}
                      {p.decline_reason && (
                        <div className="flex items-start gap-2">
                          <div className="w-2 h-2 rounded-full bg-destructive mt-1.5 shrink-0" />
                          <span>Declined: <span className="text-muted-foreground">{p.decline_reason}</span></span>
                        </div>
                      )}
                      {!p.assigned_by && !p.accepted_at && !p.approved_by && !p.decline_reason && (
                        <p className="text-muted-foreground">No approval history yet</p>
                      )}
                    </div>
                  </div>
                </div>
              </>
            );
          })()}
        </DialogContent>
      </Dialog>

      {/* Report Detail Dialog */}
      <Dialog open={!!selectedReport} onOpenChange={(open) => !open && setSelectedReport(null)}>
        <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
          {selectedReport && (() => {
            const r = selectedReport;
            const st = reportStatusLabel(r.status);
            const materials = (r.materials_used || []) as MaterialUsage[];
            return (
              <>
                <DialogHeader>
                  <DialogTitle className="font-heading text-lg">Daily Report Details</DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <Badge variant={st.variant} className="text-sm">{st.label}</Badge>
                    <span className="text-xs text-muted-foreground">{r.date}</span>
                  </div>

                  <Separator />

                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div className="flex items-center gap-2"><User className="w-3.5 h-3.5 text-muted-foreground" /><span className="text-muted-foreground">Employee</span></div>
                    <div className="font-medium">{r.employee_name}</div>

                    <div className="flex items-center gap-2"><Package className="w-3.5 h-3.5 text-muted-foreground" /><span className="text-muted-foreground">Product</span></div>
                    <div className="font-medium">{r.product_type}</div>

                    <div className="flex items-center gap-2"><Hammer className="w-3.5 h-3.5 text-muted-foreground" /><span className="text-muted-foreground">Work Type</span></div>
                    <div className="font-medium capitalize">{r.work_type.replace('_', ' ')}</div>

                    <div className="flex items-center gap-2"><Hash className="w-3.5 h-3.5 text-muted-foreground" /><span className="text-muted-foreground">Qty Completed</span></div>
                    <div className="font-medium">{r.quantity_completed}</div>

                    <div className="text-muted-foreground">Total Progress</div>
                    <div className="font-medium">{r.total_progress}</div>

                    {r.receipt_number && (<>
                      <div className="text-muted-foreground">Receipt #</div>
                      <div className="font-medium">{r.receipt_number}</div>
                    </>)}
                    {r.order_number && (<>
                      <div className="text-muted-foreground">Order #</div>
                      <div className="font-medium">{r.order_number}</div>
                    </>)}
                  </div>

                  <Separator />

                  <div>
                    <p className="text-sm font-medium mb-1">Task Worked On</p>
                    <p className="text-sm text-muted-foreground whitespace-pre-wrap">{r.task_worked_on}</p>
                  </div>

                  {r.issues && (
                    <div>
                      <p className="text-sm font-medium mb-1">Issues Reported</p>
                      <p className="text-sm text-destructive/80 whitespace-pre-wrap">{r.issues}</p>
                    </div>
                  )}

                  {materials.length > 0 && (
                    <>
                      <Separator />
                      <div>
                        <p className="text-sm font-medium mb-2">Materials Used</p>
                        <div className="space-y-1">
                          {materials.map((m, i) => (
                            <div key={i} className="flex justify-between text-sm bg-muted/50 rounded px-3 py-1.5">
                              <span>{m.name}</span>
                              <span className="text-muted-foreground">{m.quantity} {m.unit}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </>
                  )}

                  <Separator />

                  <div>
                    <p className="text-sm font-medium mb-2">Approval History & Comments</p>
                    <div className="space-y-2 text-sm">
                      {r.verified_by && (
                        <div className="flex items-start gap-2">
                          <div className="w-2 h-2 rounded-full bg-info mt-1.5 shrink-0" />
                          <span>Verified by <span className="font-medium">{r.verified_by}</span></span>
                        </div>
                      )}
                      {r.confirmed_by && (
                        <div className="flex items-start gap-2">
                          <div className="w-2 h-2 rounded-full bg-secondary mt-1.5 shrink-0" />
                          <span>Supervisor confirmed by <span className="font-medium">{r.confirmed_by}</span></span>
                        </div>
                      )}
                      {r.supervisor_comment && (
                        <div className="flex items-start gap-2 pl-4">
                          <MessageSquare className="w-3.5 h-3.5 text-muted-foreground mt-0.5 shrink-0" />
                          <span className="text-muted-foreground italic">"{r.supervisor_comment}"</span>
                        </div>
                      )}
                      {r.approved_by && (
                        <div className="flex items-start gap-2">
                          <div className="w-2 h-2 rounded-full bg-success mt-1.5 shrink-0" />
                          <span>Admin approved by <span className="font-medium">{r.approved_by}</span></span>
                        </div>
                      )}
                      {r.admin_comment && (
                        <div className="flex items-start gap-2 pl-4">
                          <MessageSquare className="w-3.5 h-3.5 text-muted-foreground mt-0.5 shrink-0" />
                          <span className="text-muted-foreground italic">"{r.admin_comment}"</span>
                        </div>
                      )}
                      {r.reject_comment && (
                        <div className="flex items-start gap-2">
                          <div className="w-2 h-2 rounded-full bg-destructive mt-1.5 shrink-0" />
                          <span className="text-destructive/80">Rejected: {r.reject_comment}</span>
                        </div>
                      )}
                      {!r.verified_by && !r.confirmed_by && !r.approved_by && !r.reject_comment && (
                        <p className="text-muted-foreground">No approval history yet</p>
                      )}
                    </div>
                  </div>
                </div>
              </>
            );
          })()}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminDashboard;
