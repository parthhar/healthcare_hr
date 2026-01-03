"use client";

/**
 * Appointment detail page
 */
import { useParams, useRouter } from "next/navigation";
import { useAppointment, useUpdateAppointment, useProviders } from "@/lib/hooks";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { format } from "date-fns";
import { ArrowLeft } from "lucide-react";
import { useState } from "react";
import type { AppointmentStatus } from "@/lib/api/types";

const statusOptions: { value: AppointmentStatus; label: string }[] = [
  { value: "SCHEDULED", label: "Scheduled" },
  { value: "CONFIRMED", label: "Confirmed" },
  { value: "COMPLETED", label: "Completed" },
  { value: "CANCELLED", label: "Cancelled" },
  { value: "NO_SHOW", label: "No Show" },
];

export default function AppointmentDetailPage() {
  const params = useParams();
  const router = useRouter();
  const appointmentId = params.id as string;

  const { data: appointment, isLoading: appointmentLoading } = useAppointment(appointmentId);
  const { data: providers } = useProviders({ is_active: true, limit: 100 });
  const updateAppointment = useUpdateAppointment();

  const [selectedStatus, setSelectedStatus] = useState<AppointmentStatus | null>(null);

  if (appointmentLoading) {
    return (
      <main className="container mx-auto py-8 px-4">
        <p className="text-muted-foreground">Loading appointment...</p>
      </main>
    );
  }

  if (!appointment) {
    return (
      <main className="container mx-auto py-8 px-4">
        <Card>
          <CardHeader>
            <CardTitle>Appointment Not Found</CardTitle>
            <CardDescription>The appointment you're looking for doesn't exist.</CardDescription>
          </CardHeader>
        </Card>
      </main>
    );
  }

  const provider = providers?.find((p) => p.id === appointment.provider_id);
  const appointmentDate = new Date(`${appointment.appointment_date}T${appointment.appointment_time}`);
  const currentStatus = selectedStatus || appointment.status;

  const handleStatusChange = async (newStatus: AppointmentStatus) => {
    setSelectedStatus(newStatus);
    try {
      await updateAppointment.mutateAsync({
        id: appointmentId,
        data: { status: newStatus },
      });
    } catch (error) {
      // Revert on error
      setSelectedStatus(null);
      console.error("Failed to update appointment status:", error);
    }
  };

  return (
    <main className="container mx-auto py-8 px-4">
      <div className="mb-6">
        <Button
          variant="ghost"
          onClick={() => router.back()}
          className="mb-4"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back
        </Button>
        <h1 className="text-4xl font-bold mb-2">Appointment Details</h1>
        <p className="text-muted-foreground">View and manage appointment information</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <div className="flex items-start justify-between">
              <div>
                <CardTitle>{appointment.patient_name}</CardTitle>
                <CardDescription>{appointment.patient_email}</CardDescription>
              </div>
              <Badge variant={currentStatus === "CANCELLED" || currentStatus === "NO_SHOW" ? "destructive" : currentStatus === "COMPLETED" ? "secondary" : "default"}>
                {statusOptions.find(opt => opt.value === currentStatus)?.label || currentStatus}
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="text-sm font-medium text-muted-foreground">Date & Time</label>
              <p className="text-base">{format(appointmentDate, "EEEE, MMMM d, yyyy 'at' h:mm a")}</p>
            </div>
            <div>
              <label className="text-sm font-medium text-muted-foreground">Duration</label>
              <p className="text-base">{appointment.duration_minutes} minutes</p>
            </div>
            {appointment.patient_phone && (
              <div>
                <label className="text-sm font-medium text-muted-foreground">Phone</label>
                <p className="text-base">{appointment.patient_phone}</p>
              </div>
            )}
            {provider && (
              <div>
                <label className="text-sm font-medium text-muted-foreground">Provider</label>
                <p className="text-base">{provider.name}</p>
                {provider.specialty && (
                  <p className="text-sm text-muted-foreground">{provider.specialty}</p>
                )}
              </div>
            )}
            {appointment.reason && (
              <div>
                <label className="text-sm font-medium text-muted-foreground">Reason</label>
                <p className="text-base">{appointment.reason}</p>
              </div>
            )}
            {appointment.notes && (
              <div>
                <label className="text-sm font-medium text-muted-foreground">Notes</label>
                <p className="text-base whitespace-pre-wrap">{appointment.notes}</p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Update Status</CardTitle>
            <CardDescription>Change the appointment status</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium mb-2 block">Status</label>
                <Select
                  value={currentStatus}
                  onValueChange={handleStatusChange}
                  disabled={updateAppointment.isPending}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select status" />
                  </SelectTrigger>
                  <SelectContent>
                    {statusOptions.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              {updateAppointment.isPending && (
                <p className="text-sm text-muted-foreground">Updating status...</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}

