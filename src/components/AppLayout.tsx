import React from 'react';
import { NavLink } from 'react-router-dom';
import { useApp } from '@/context/AppContext';
import { ClipboardList, LayoutDashboard, FileText, Shield, Users, ScrollText, LogOut, CheckSquare, Eye } from 'lucide-react';
import { Button } from '@/components/ui/button';

const AppLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { profile, role, signOut } = useApp();

  const employeeLinks = [
    { to: '/', icon: LayoutDashboard, label: 'Dashboard' },
    { to: '/my-plans', icon: ClipboardList, label: 'My Plans' },
    { to: '/daily-report', icon: FileText, label: 'Daily Report' },
  ];

  const supervisorLinks = [
    { to: '/', icon: LayoutDashboard, label: 'Dashboard' },
    { to: '/confirm-reports', icon: CheckSquare, label: 'Confirm Reports' },
    { to: '/view-plans', icon: Eye, label: 'View Plans' },
    { to: '/audit-log', icon: ScrollText, label: 'Audit Trail' },
  ];

  const adminLinks = [
    { to: '/', icon: LayoutDashboard, label: 'Dashboard' },
    { to: '/weekly-plan', icon: ClipboardList, label: 'Assign Plans' },
    { to: '/approve-reports', icon: Shield, label: 'Approve Reports' },
    { to: '/materials', icon: ScrollText, label: 'Material Control' },
    { to: '/audit-log', icon: Users, label: 'Audit Trail' },
  ];

  const links = role === 'admin' ? adminLinks : role === 'supervisor' ? supervisorLinks : employeeLinks;

  const roleLabel = role === 'admin' ? '👨‍💼 Admin' : role === 'supervisor' ? '👨‍🔧 Supervisor' : '👷 Employee';

  return (
    <div className="flex h-screen">
      <aside className="w-64 bg-sidebar text-sidebar-foreground flex flex-col shrink-0">
        <div className="p-5 border-b border-sidebar-border">
          <h1 className="font-heading text-lg font-bold text-sidebar-primary">LSW Plans</h1>
          <p className="text-xs text-sidebar-foreground/60 mt-0.5">Production Management</p>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {links.map(link => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.to === '/'}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-sidebar-accent text-sidebar-primary'
                    : 'text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground'
                }`
              }
            >
              <link.icon className="w-4 h-4" />
              {link.label}
            </NavLink>
          ))}
        </nav>

        <div className="p-4 border-t border-sidebar-border space-y-3">
          <div>
            <p className="text-sm font-medium text-sidebar-foreground">{profile?.full_name}</p>
            <p className="text-xs text-sidebar-foreground/50">{roleLabel}</p>
          </div>
          <Button variant="ghost" size="sm" onClick={signOut} className="w-full justify-start text-sidebar-foreground/60 hover:text-sidebar-foreground">
            <LogOut className="w-4 h-4 mr-2" /> Sign Out
          </Button>
        </div>
      </aside>

      <main className="flex-1 overflow-auto">
        <div className="p-6 max-w-6xl mx-auto">
          {children}
        </div>
      </main>
    </div>
  );
};

export default AppLayout;
