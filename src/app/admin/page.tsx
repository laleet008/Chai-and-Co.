import { redirect } from 'next/navigation';

// The console root simply funnels into the dashboard.
export default function AdminIndexPage() {
  redirect('/admin/dashboard');
}
