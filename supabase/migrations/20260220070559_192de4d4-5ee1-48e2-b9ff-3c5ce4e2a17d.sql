
-- Add new enum values only (must be committed separately)
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'supervisor';
ALTER TYPE public.plan_status ADD VALUE IF NOT EXISTS 'assigned';
ALTER TYPE public.plan_status ADD VALUE IF NOT EXISTS 'accepted';
ALTER TYPE public.plan_status ADD VALUE IF NOT EXISTS 'in_progress';
ALTER TYPE public.plan_status ADD VALUE IF NOT EXISTS 'completed';
ALTER TYPE public.report_status ADD VALUE IF NOT EXISTS 'supervisor_confirmed';
ALTER TYPE public.report_status ADD VALUE IF NOT EXISTS 'admin_approved';
ALTER TYPE public.report_status ADD VALUE IF NOT EXISTS 'closed';
