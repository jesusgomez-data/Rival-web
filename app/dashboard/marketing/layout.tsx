import { redirect } from 'next/navigation';
import { isUserAdmin } from '@/utils/admin';

export default async function MarketingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const admin = await isUserAdmin();
  if (!admin) {
    redirect('/dashboard');
  }
  return <>{children}</>;
}
