import { useApp } from '@/context/AppContext';
import EmployeeDashboard from '@/pages/EmployeeDashboard';
import AdminDashboard from '@/pages/AdminDashboard';
import SupervisorDashboard from '@/pages/SupervisorDashboard';

const Index = () => {
  const { role } = useApp();
  if (role === 'admin') return <AdminDashboard />;
  if (role === 'supervisor') return <SupervisorDashboard />;
  return <EmployeeDashboard />;
};

export default Index;
