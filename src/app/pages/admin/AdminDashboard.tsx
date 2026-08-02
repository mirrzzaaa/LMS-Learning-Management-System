import { Outlet } from 'react-router';
import { DashboardLayout } from '../../components/DashboardLayout';

export default function AdminDashboard() {
  return (
    <DashboardLayout role="admin">
      <Outlet />
    </DashboardLayout>
  );
}
