import { redirect } from 'next/navigation';

export default function CenterOwnerLoginRedirect() {
  redirect('/login?next=center');
}
