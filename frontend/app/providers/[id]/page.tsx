"use client";

/**
 * Provider detail page
 */
import { useProvider, useProviderAvailability, useAppointments } from "@/lib/hooks";
import { useParams } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { AppointmentCard } from "@/components/appointments/appointment-card";
import { StatusBadge } from "@/components/shared/status-badge";

export default function ProviderDetailPage() {
  const params = useParams();
  const providerId = params.id as string;

  const { data: provider, isLoading: providerLoading } = useProvider(providerId);
  const { data: availability } = useProviderAvailability(providerId);
  const { data: appointments } = useAppointments({
    provider_id: providerId,
    limit: 50,
  });

  const dayNames = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

  if (providerLoading) {
    return (
      <main className="container mx-auto py-8 px-4">
        <p className="text-muted-foreground">Loading provider...</p>
      </main>
    );
  }

  if (!provider) {
    return (
      <main className="container mx-auto py-8 px-4">
        <Card>
          <CardHeader>
            <CardTitle>Provider Not Found</CardTitle>
            <CardDescription>The provider you're looking for doesn't exist.</CardDescription>
          </CardHeader>
        </Card>
      </main>
    );
  }

  return (
    <main className="container mx-auto py-8 px-4">
      <div className="mb-8">
        <h1 className="text-4xl font-bold mb-2">{provider.name}</h1>
        <div className="flex items-center gap-2 mb-2">
          <Badge variant="outline">{provider.specialty}</Badge>
          {provider.is_active ? (
            <Badge variant="default">Active</Badge>
          ) : (
            <Badge variant="secondary">Inactive</Badge>
          )}
        </div>
        <p className="text-muted-foreground">{provider.email}</p>
        {provider.phone && <p className="text-muted-foreground">Phone: {provider.phone}</p>}
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Provider Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {provider.bio && (
              <div>
                <h3 className="font-semibold mb-2">Biography</h3>
                <p className="text-muted-foreground">{provider.bio}</p>
              </div>
            )}
            {provider.license_number && (
              <div>
                <h3 className="font-semibold mb-2">License Number</h3>
                <p className="text-muted-foreground">{provider.license_number}</p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Weekly Availability</CardTitle>
            <CardDescription>Recurring schedule</CardDescription>
          </CardHeader>
          <CardContent>
            {availability && availability.length > 0 ? (
              <div className="space-y-2">
                {availability.map((avail) => (
                  <div key={avail.id} className="flex items-center justify-between">
                    <span className="font-medium">{dayNames[avail.day_of_week]}</span>
                    <span className="text-muted-foreground">
                      {avail.start_time} - {avail.end_time}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-muted-foreground">No availability set</p>
            )}
          </CardContent>
        </Card>
      </div>

      <Card className="mt-6">
        <CardHeader>
          <CardTitle>Recent Appointments</CardTitle>
          <CardDescription>Appointments with this provider</CardDescription>
        </CardHeader>
        <CardContent>
          {appointments && appointments.length > 0 ? (
            <div className="space-y-4">
              {appointments.slice(0, 10).map((appointment) => (
                <AppointmentCard key={appointment.id} appointment={appointment} />
              ))}
            </div>
          ) : (
            <p className="text-muted-foreground">No appointments found</p>
          )}
        </CardContent>
      </Card>
    </main>
  );
}

