import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AppProvider, useApp } from "@/context/AppContext";
import AppLayout from "@/components/AppLayout";
import AuthPage from "./pages/AuthPage";
import Index from "./pages/Index";
import WeeklyPlanForm from "./pages/WeeklyPlanForm";
import EmployeePlans from "./pages/EmployeePlans";
import DailyReportForm from "./pages/DailyReportForm";
import SupervisorConfirmReports from "./pages/SupervisorConfirmReports";
import AdminApproveReports from "./pages/AdminApproveReports";
import ViewPlans from "./pages/ViewPlans";
import MaterialControl from "./pages/MaterialControl";
import AuditLog from "./pages/AuditLog";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const AuthenticatedApp = () => {
  const { user, loading } = useApp();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <h2 className="font-heading text-lg font-bold text-primary">Leather Sole Works</h2>
          <p className="text-sm text-muted-foreground mt-2">Loading...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <AuthPage />;
  }

  return (
    <AppLayout>
      <Routes>
        <Route path="/" element={<Index />} />
        {/* Admin */}
        <Route path="/weekly-plan" element={<WeeklyPlanForm />} />
        <Route path="/approve-reports" element={<AdminApproveReports />} />
        <Route path="/materials" element={<MaterialControl />} />
        {/* Supervisor */}
        <Route path="/confirm-reports" element={<SupervisorConfirmReports />} />
        <Route path="/view-plans" element={<ViewPlans />} />
        {/* Employee */}
        <Route path="/my-plans" element={<EmployeePlans />} />
        <Route path="/daily-report" element={<DailyReportForm />} />
        {/* Shared */}
        <Route path="/audit-log" element={<AuditLog />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </AppLayout>
  );
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <AppProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <AuthenticatedApp />
        </BrowserRouter>
      </AppProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
