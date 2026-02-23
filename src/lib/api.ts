import { supabase } from '@/integrations/supabase/client';

export interface MaterialUsage {
  name: string;
  unit: 'cm' | 'pairs' | 'pieces';
  quantity: number;
}

export type WorkType = 'repair' | 'custom_order' | 'stock';
export type PlanStatus = 'assigned' | 'accepted' | 'in_progress' | 'completed' | 'pending' | 'approved' | 'declined';
export type ReportStatus = 'pending' | 'supervisor_confirmed' | 'admin_approved' | 'rejected' | 'closed' | 'approved' | 'flagged';

export interface WeeklyPlan {
  id: string;
  employee_id: string;
  employee_name: string;
  week_start: string;
  work_type: WorkType;
  receipt_number?: string;
  order_number?: string;
  product_type: string;
  task_description: string;
  target_quantity: number;
  materials_required: MaterialUsage[];
  deadline: string;
  status: PlanStatus;
  decline_reason?: string;
  approved_by?: string;
  assigned_by?: string;
  accepted_at?: string;
  created_at: string;
  updated_at: string;
}

export interface DailyReport {
  id: string;
  employee_id: string;
  employee_name: string;
  date: string;
  work_type: WorkType;
  receipt_number?: string;
  order_number?: string;
  product_type: string;
  task_worked_on: string;
  quantity_completed: number;
  total_progress: number;
  materials_used: MaterialUsage[];
  issues: string;
  status: ReportStatus;
  reject_comment?: string;
  verified_by?: string;
  supervisor_comment?: string;
  admin_comment?: string;
  confirmed_by?: string;
  approved_by?: string;
  created_at: string;
}

export interface AuditEntry {
  id: string;
  action: string;
  entity_type: string;
  entity_id: string;
  performed_by: string;
  performed_by_id: string;
  details: string;
  created_at: string;
}

export interface EmployeeProfile {
  user_id: string;
  full_name: string;
}

// ===== API Functions =====

export async function fetchEmployees(): Promise<EmployeeProfile[]> {
  // Fetch profiles that have employee role
  const { data: roles, error: rolesErr } = await supabase
    .from('user_roles')
    .select('user_id')
    .eq('role', 'employee');
  if (rolesErr) throw rolesErr;
  
  const employeeIds = (roles || []).map(r => r.user_id);
  if (employeeIds.length === 0) return [];
  
  const { data: profiles, error: profErr } = await supabase
    .from('profiles')
    .select('user_id, full_name')
    .in('user_id', employeeIds);
  if (profErr) throw profErr;
  
  return (profiles || []) as EmployeeProfile[];
}

export async function fetchWeeklyPlans(): Promise<WeeklyPlan[]> {
  const { data, error } = await supabase.from('weekly_plans').select('*').order('created_at', { ascending: false });
  if (error) throw error;
  return (data || []) as unknown as WeeklyPlan[];
}

export async function createWeeklyPlan(plan: Omit<WeeklyPlan, 'id' | 'created_at' | 'updated_at' | 'status'>) {
  const { data, error } = await supabase.from('weekly_plans').insert({
    employee_id: plan.employee_id,
    employee_name: plan.employee_name,
    week_start: plan.week_start,
    work_type: plan.work_type,
    receipt_number: plan.receipt_number || null,
    order_number: plan.order_number || null,
    product_type: plan.product_type,
    task_description: plan.task_description,
    target_quantity: plan.target_quantity,
    materials_required: plan.materials_required as unknown as Record<string, unknown>[],
    deadline: plan.deadline,
    assigned_by: plan.assigned_by || null,
  } as any).select().single();
  if (error) throw error;
  return data;
}

export async function acceptWeeklyPlan(planId: string) {
  const { error } = await supabase.from('weekly_plans').update({
    status: 'accepted',
    accepted_at: new Date().toISOString(),
  } as any).eq('id', planId);
  if (error) throw error;
}

export async function updatePlanStatus(planId: string, status: PlanStatus, approvedBy: string, reason?: string) {
  const { error } = await supabase.from('weekly_plans').update({
    status,
    approved_by: status === 'approved' ? approvedBy : null,
    decline_reason: reason || null,
  } as any).eq('id', planId);
  if (error) throw error;
}

export async function fetchDailyReports(): Promise<DailyReport[]> {
  const { data, error } = await supabase.from('daily_reports').select('*').order('created_at', { ascending: false });
  if (error) throw error;
  return (data || []) as unknown as DailyReport[];
}

export async function createDailyReport(report: Omit<DailyReport, 'id' | 'created_at' | 'status'>) {
  const { data, error } = await supabase.from('daily_reports').insert({
    employee_id: report.employee_id,
    employee_name: report.employee_name,
    date: report.date,
    work_type: report.work_type,
    receipt_number: report.receipt_number || null,
    order_number: report.order_number || null,
    product_type: report.product_type,
    task_worked_on: report.task_worked_on,
    quantity_completed: report.quantity_completed,
    total_progress: report.total_progress,
    materials_used: report.materials_used as unknown as Record<string, unknown>[],
    issues: report.issues || '',
  } as any).select().single();
  if (error) throw error;
  return data;
}

export async function supervisorConfirmReport(reportId: string, confirmedBy: string, comment?: string) {
  const { error } = await supabase.from('daily_reports').update({
    status: 'supervisor_confirmed',
    confirmed_by: confirmedBy,
    supervisor_comment: comment || null,
  } as any).eq('id', reportId);
  if (error) throw error;
}

export async function supervisorRejectReport(reportId: string, confirmedBy: string, comment: string) {
  const { error } = await supabase.from('daily_reports').update({
    status: 'rejected',
    confirmed_by: confirmedBy,
    supervisor_comment: comment,
  } as any).eq('id', reportId);
  if (error) throw error;
}

export async function adminApproveReport(reportId: string, approvedBy: string, comment?: string) {
  const { error } = await supabase.from('daily_reports').update({
    status: 'admin_approved',
    approved_by: approvedBy,
    admin_comment: comment || null,
  } as any).eq('id', reportId);
  if (error) throw error;
}

export async function adminRejectReport(reportId: string, approvedBy: string, comment: string) {
  const { error } = await supabase.from('daily_reports').update({
    status: 'rejected',
    approved_by: approvedBy,
    admin_comment: comment,
    reject_comment: comment,
  } as any).eq('id', reportId);
  if (error) throw error;
}

export async function updateReportStatus(reportId: string, status: ReportStatus, verifiedBy: string, comment?: string) {
  const { error } = await supabase.from('daily_reports').update({
    status,
    verified_by: verifiedBy,
    reject_comment: comment || null,
  } as any).eq('id', reportId);
  if (error) throw error;
}

export async function createAuditEntry(entry: Omit<AuditEntry, 'id' | 'created_at'>) {
  await supabase.from('audit_log').insert(entry as any);
}

export async function fetchAuditLog(): Promise<AuditEntry[]> {
  const { data, error } = await supabase.from('audit_log').select('*').order('created_at', { ascending: false });
  if (error) throw error;
  return (data || []) as unknown as AuditEntry[];
}
