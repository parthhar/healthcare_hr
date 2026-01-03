"use client";

/**
 * Appointment card component
 */
import { useRouter } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { Appointment } from "@/lib/api/types";
import { format } from "date-fns";

interface AppointmentCardProps {
  appointment: Appointment;
}

const statusColors: Record<Appointment["status"], "default" | "secondary" | "destructive" | "outline"> = {
  SCHEDULED: "default",
  CONFIRMED: "default",
  COMPLETED: "secondary",
  CANCELLED: "destructive",
  NO_SHOW: "destructive",
};

const statusLabels: Record<Appointment["status"], string> = {
  SCHEDULED: "Scheduled",
  CONFIRMED: "Confirmed",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
  NO_SHOW: "No Show",
};

export function AppointmentCard({ appointment }: AppointmentCardProps) {
  const router = useRouter();
  const appointmentDate = new Date(`${appointment.appointment_date}T${appointment.appointment_time}`);
  const statusColor = statusColors[appointment.status] || "outline";

  const handleClick = () => {
    router.push(`/appointments/${appointment.id}`);
  };

  return (
    <Card 
      className="cursor-pointer hover:bg-accent transition-colors"
      onClick={handleClick}
    >
      <CardHeader>
        <div className="flex items-start justify-between">
          <div>
            <CardTitle>{appointment.patient_name}</CardTitle>
            <CardDescription>{appointment.patient_email}</CardDescription>
          </div>
          <Badge variant={statusColor}>{statusLabels[appointment.status] || appointment.status}</Badge>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium">Date & Time:</span>
            <span className="text-sm text-muted-foreground">
              {format(appointmentDate, "MMM d, yyyy 'at' h:mm a")}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium">Duration:</span>
            <span className="text-sm text-muted-foreground">{appointment.duration_minutes} minutes</span>
          </div>
          {appointment.patient_phone && (
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium">Phone:</span>
              <span className="text-sm text-muted-foreground">{appointment.patient_phone}</span>
            </div>
          )}
          {appointment.reason && (
            <div>
              <span className="text-sm font-medium">Reason:</span>
              <p className="text-sm text-muted-foreground">{appointment.reason}</p>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

