import { Outlet } from 'react-router';
import { DashboardLayout } from '../../components/DashboardLayout';

export default function MentorDashboard() {
  return (
    <DashboardLayout role="mentor">
      <Outlet />
    </DashboardLayout>
  );
}
