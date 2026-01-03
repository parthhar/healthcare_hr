"use client";

/**
 * Dashboard page
 */
import { useState } from "react";
import { useAppointments, useProviders } from "@/lib/hooks";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { AppointmentCard } from "@/components/appointments/appointment-card";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { format } from "date-fns";

export default function Home() {
  // Use useState to avoid hydration mismatch (only runs on client)
  const [todayDate] = useState(() => format(new Date(), "yyyy-MM-dd"));
  
  // Get upcoming appointments (today and future)
  const { data: appointments, isLoading: appointmentsLoading } = useAppointments({
    limit: 100,
    start_date: todayDate,
  });

  // Get all appointments for total count
  const { data: allAppointments, isLoading: allAppointmentsLoading } = useAppointments({
    limit: 1000,
  });

  const { data: providers, isLoading: providersLoading } = useProviders({
    is_active: true,
    limit: 100,
  });

  // Filter for upcoming appointments: SCHEDULED or CONFIRMED status
  // (start_date filter already ensures we only get today and future dates)
  const upcomingAppointments = appointments?.filter(
    (apt) => apt.status === "SCHEDULED" || apt.status === "CONFIRMED"
  ) || [];

  return (
    <main className="container mx-auto py-8 px-4">
      <div className="mb-8">
        <h1 className="text-4xl font-bold mb-2">Appointment Manager Dashboard</h1>
      </div>

      <div className="grid gap-6 md:grid-cols-3 mb-8">
        <Card>
          <CardHeader>
            <CardTitle>Total Providers</CardTitle>
            <CardDescription>Active healthcare providers</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">
              {providersLoading ? "..." : providers?.length || 0}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Upcoming Appointments</CardTitle>
            <CardDescription>Today and future</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">
              {appointmentsLoading ? "..." : upcomingAppointments.length}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Total Appointments</CardTitle>
            <CardDescription>All time</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">
              {allAppointmentsLoading ? "..." : allAppointments?.length || 0}
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 md:grid-cols-2 mb-8">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Upcoming Appointments</CardTitle>
                <CardDescription>Next scheduled appointments</CardDescription>
              </div>
              <Link href="/appointments">
                <Button variant="outline">View All</Button>
              </Link>
            </div>
          </CardHeader>
          <CardContent>
            {appointmentsLoading ? (
              <p className="text-muted-foreground">Loading...</p>
            ) : upcomingAppointments.length > 0 ? (
              <div className="space-y-4">
                {upcomingAppointments.slice(0, 5).map((appointment) => (
                  <AppointmentCard key={appointment.id} appointment={appointment} />
                ))}
              </div>
            ) : (
              <p className="text-muted-foreground">No upcoming appointments</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Quick Actions</CardTitle>
                <CardDescription>Common tasks</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <Link href="/appointments?action=create">
                <Button className="w-full" variant="default">
                  Create New Appointment
                </Button>
              </Link>
              <Link href="/providers">
                <Button className="w-full" variant="outline">
                  View Providers
                </Button>
              </Link>
              <Link href="/schedule">
                <Button className="w-full" variant="outline">
                  View Schedule
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
