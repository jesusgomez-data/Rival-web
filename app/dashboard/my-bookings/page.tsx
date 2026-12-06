import { Suspense } from 'react'
import { createClient } from '@/utils/supabase/server'
import { redirect } from 'next/navigation'
import { Loader2 } from 'lucide-react'
import { getClientBookings } from '@/app/dashboard/gyms/professional-service-actions'
import { getMyUpcomingClasses } from '@/app/dashboard/gyms/schedule-actions'
import { getMyMembershipPayments } from '@/app/dashboard/gyms/payment-history-actions'
import MyBookingsHub from './MyBookingsHub'

export const metadata = {
    title: 'Mis Reservas | RivalFit',
    description: 'Gestiona tus clases reservadas, sesiones con profesionales y recibos.',
}

export default async function MyBookingsPage() {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) redirect('/login')

    const [bookings, myClasses, payments] = await Promise.all([
        getClientBookings(user.id),
        getMyUpcomingClasses(),
        getMyMembershipPayments(),
    ])

    return (
        <Suspense
            fallback={
                <div className="flex items-center justify-center min-h-[50vh]">
                    <Loader2 className="w-8 h-8 text-brand-red animate-spin" />
                </div>
            }
        >
            <MyBookingsHub
                initialEnrollments={(myClasses.enrollments || []) as any}
                initialWaitlist={(myClasses.waitlist || []) as any}
                initialBookings={bookings || []}
                initialPayments={(payments || []) as any}
            />
        </Suspense>
    )
}
