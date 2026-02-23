
-- Create enum for work types
CREATE TYPE public.work_type AS ENUM ('repair', 'custom_order', 'stock');

-- Create enum for plan status
CREATE TYPE public.plan_status AS ENUM ('pending', 'approved', 'declined');

-- Create enum for report status  
CREATE TYPE public.report_status AS ENUM ('pending', 'approved', 'rejected', 'flagged');

-- Create enum for user roles
CREATE TYPE public.app_role AS ENUM ('admin', 'employee');

-- Profiles table
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- User roles table (separate from profiles for security)
CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role app_role NOT NULL DEFAULT 'employee',
  UNIQUE (user_id, role)
);

ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- Security definer function to check roles
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role app_role)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  )
$$;

-- Function to get user role
CREATE OR REPLACE FUNCTION public.get_user_role(_user_id UUID)
RETURNS app_role
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM public.user_roles
  WHERE user_id = _user_id
  LIMIT 1
$$;

-- Weekly plans table
CREATE TABLE public.weekly_plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  employee_name TEXT NOT NULL,
  week_start DATE NOT NULL,
  work_type work_type NOT NULL,
  receipt_number TEXT,
  order_number TEXT,
  product_type TEXT NOT NULL,
  task_description TEXT NOT NULL,
  target_quantity INTEGER NOT NULL,
  materials_required JSONB NOT NULL DEFAULT '[]',
  deadline DATE NOT NULL,
  status plan_status NOT NULL DEFAULT 'pending',
  decline_reason TEXT,
  approved_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.weekly_plans ENABLE ROW LEVEL SECURITY;

-- Daily reports table
CREATE TABLE public.daily_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  employee_name TEXT NOT NULL,
  date DATE NOT NULL,
  work_type work_type NOT NULL,
  receipt_number TEXT,
  order_number TEXT,
  product_type TEXT NOT NULL,
  task_worked_on TEXT NOT NULL,
  quantity_completed INTEGER NOT NULL DEFAULT 0,
  total_progress INTEGER NOT NULL DEFAULT 0,
  materials_used JSONB NOT NULL DEFAULT '[]',
  issues TEXT DEFAULT '',
  status report_status NOT NULL DEFAULT 'pending',
  reject_comment TEXT,
  verified_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.daily_reports ENABLE ROW LEVEL SECURITY;

-- Audit log table
CREATE TABLE public.audit_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id UUID NOT NULL,
  performed_by TEXT NOT NULL,
  performed_by_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  details TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.audit_log ENABLE ROW LEVEL SECURITY;

-- ===== RLS POLICIES =====

-- Profiles: users see own, admins see all
CREATE POLICY "Users can view own profile" ON public.profiles
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Admins can view all profiles" ON public.profiles
  FOR SELECT USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Users can insert own profile" ON public.profiles
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own profile" ON public.profiles
  FOR UPDATE USING (auth.uid() = user_id);

-- User roles: viewable by owner and admins
CREATE POLICY "Users can view own role" ON public.user_roles
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Admins can view all roles" ON public.user_roles
  FOR SELECT USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can manage roles" ON public.user_roles
  FOR ALL USING (public.has_role(auth.uid(), 'admin'));

-- Weekly plans: employees see own, admins see all
CREATE POLICY "Employees see own plans" ON public.weekly_plans
  FOR SELECT USING (auth.uid() = employee_id);

CREATE POLICY "Admins see all plans" ON public.weekly_plans
  FOR SELECT USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Employees create own plans" ON public.weekly_plans
  FOR INSERT WITH CHECK (auth.uid() = employee_id);

CREATE POLICY "Admins update plans" ON public.weekly_plans
  FOR UPDATE USING (public.has_role(auth.uid(), 'admin'));

-- Daily reports: employees see own, admins see all
CREATE POLICY "Employees see own reports" ON public.daily_reports
  FOR SELECT USING (auth.uid() = employee_id);

CREATE POLICY "Admins see all reports" ON public.daily_reports
  FOR SELECT USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Employees create own reports" ON public.daily_reports
  FOR INSERT WITH CHECK (auth.uid() = employee_id);

CREATE POLICY "Admins update reports" ON public.daily_reports
  FOR UPDATE USING (public.has_role(auth.uid(), 'admin'));

-- Audit log: admins can read, system inserts via trigger
CREATE POLICY "Admins can read audit log" ON public.audit_log
  FOR SELECT USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Authenticated users can insert audit" ON public.audit_log
  FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);

-- ===== TRIGGERS =====

-- Auto-create profile + role on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (user_id, full_name)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email));
  
  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, COALESCE((NEW.raw_user_meta_data->>'role')::app_role, 'employee'));
  
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Updated_at trigger
CREATE OR REPLACE FUNCTION public.update_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER update_weekly_plans_updated_at
  BEFORE UPDATE ON public.weekly_plans
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();
