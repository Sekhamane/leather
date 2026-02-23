
-- New columns on weekly_plans
ALTER TABLE public.weekly_plans ADD COLUMN IF NOT EXISTS assigned_by text;
ALTER TABLE public.weekly_plans ADD COLUMN IF NOT EXISTS accepted_at timestamptz;

-- Update default plan status to 'assigned'
ALTER TABLE public.weekly_plans ALTER COLUMN status SET DEFAULT 'assigned'::plan_status;

-- New columns on daily_reports for multi-level approval
ALTER TABLE public.daily_reports ADD COLUMN IF NOT EXISTS supervisor_comment text;
ALTER TABLE public.daily_reports ADD COLUMN IF NOT EXISTS admin_comment text;
ALTER TABLE public.daily_reports ADD COLUMN IF NOT EXISTS confirmed_by text;
ALTER TABLE public.daily_reports ADD COLUMN IF NOT EXISTS approved_by text;

-- RLS: Admin can INSERT weekly_plans (assign to any employee)
CREATE POLICY "Admins create plans"
ON public.weekly_plans
FOR INSERT
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

-- RLS: Employees can UPDATE own plans (to accept)
CREATE POLICY "Employees update own plans"
ON public.weekly_plans
FOR UPDATE
USING (auth.uid() = employee_id);

-- RLS: Supervisors can see all plans
CREATE POLICY "Supervisors see all plans"
ON public.weekly_plans
FOR SELECT
USING (has_role(auth.uid(), 'supervisor'::app_role));

-- RLS: Supervisors can see all daily reports
CREATE POLICY "Supervisors see all reports"
ON public.daily_reports
FOR SELECT
USING (has_role(auth.uid(), 'supervisor'::app_role));

-- RLS: Supervisors can update daily reports (confirm/reject)
CREATE POLICY "Supervisors update reports"
ON public.daily_reports
FOR UPDATE
USING (has_role(auth.uid(), 'supervisor'::app_role));

-- RLS: Supervisors can view all profiles
CREATE POLICY "Supervisors can view all profiles"
ON public.profiles
FOR SELECT
USING (has_role(auth.uid(), 'supervisor'::app_role));

-- RLS: Supervisors can view all roles
CREATE POLICY "Supervisors can view all roles"
ON public.user_roles
FOR SELECT
USING (has_role(auth.uid(), 'supervisor'::app_role));

-- RLS: Supervisors can read audit log
CREATE POLICY "Supervisors can read audit log"
ON public.audit_log
FOR SELECT
USING (has_role(auth.uid(), 'supervisor'::app_role));
