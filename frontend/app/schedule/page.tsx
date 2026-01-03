"use client";

/**
 * Schedule calendar page
 */
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAppointments, useProviders } from "@/lib/hooks";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { format, startOfWeek, addDays, isSameDay, parseISO, subDays } from "date-fns";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { AppointmentCard } from "@/components/appointments/appointment-card";
import { Badge } from "@/components/ui/badge";

export default function SchedulePage() {
  const router = useRouter();
  // Use useState with function initializer to avoid hydration mismatch
  const [selectedDate, setSelectedDate] = useState<Date>(() => new Date());
  const [todayDate] = useState(() => new Date());
  const weekStart = startOfWeek(selectedDate, { weekStartsOn: 1 }); // Monday
  const weekEnd = addDays(weekStart, 6); // Sunday

  const { data: providers } = useProviders({ is_active: true, limit: 100 });
  // Fetch all appointments in the week range (no status filter - shows all statuses including SCHEDULED)
  const { data: appointments, isLoading: appointmentsLoading } = useAppointments({
    start_date: format(weekStart, "yyyy-MM-dd"),
    end_date: format(weekEnd, "yyyy-MM-dd"),
    limit: 200,
    // No status filter - intentionally showing all appointments regardless of status
  });

  // Get all upcoming appointments to check if there are any outside current week
  const { data: allUpcomingAppointments } = useAppointments({
    start_date: format(todayDate, "yyyy-MM-dd"),
    limit: 10,
  });

  // Find the earliest upcoming appointment that's not in the current week
  const nextUpcomingAppointment = allUpcomingAppointments?.find((apt) => {
    const aptDate = parseISO(apt.appointment_date);
    return aptDate < weekStart || aptDate > weekEnd;
  });

  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  const getAppointmentsForDate = (date: Date) => {
    if (!appointments) return [];
    
    const dateStr = format(date, "yyyy-MM-dd");
    
    return appointments.filter((apt) => {
      try {
        // appointment_date from API is typically "YYYY-MM-DD" format
        const aptDateStr = apt.appointment_date.split('T')[0]; // Get just the date part if there's a time
        return aptDateStr === dateStr;
      } catch (error) {
        console.error('Error parsing appointment date:', apt.appointment_date, error);
        return false;
      }
    });
  };

  const navigateWeek = (direction: 'prev' | 'next') => {
    const newDate = addDays(weekStart, direction === 'next' ? 7 : -7);
    setSelectedDate(newDate);
  };

  return (
    <main className="container mx-auto py-8 px-4">
      <div className="mb-8">
        <h1 className="text-4xl font-bold mb-2">Schedule</h1>
        <p className="text-muted-foreground">Weekly calendar view of all appointments</p>
      </div>

      <div className="mb-6 flex items-center gap-4 flex-wrap">
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="icon"
            onClick={() => navigateWeek('prev')}
            aria-label="Previous week"
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <input
            type="date"
            value={format(selectedDate, "yyyy-MM-dd")}
            onChange={(e) => setSelectedDate(new Date(e.target.value))}
            className="px-3 py-2 border rounded-md"
          />
          <Button
            variant="outline"
            size="icon"
            onClick={() => navigateWeek('next')}
            aria-label="Next week"
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
        <Button
          variant="outline"
          onClick={() => setSelectedDate(new Date())}
        >
          Today
        </Button>
        <div className="text-sm text-muted-foreground">
          Week of {format(weekStart, "MMM d, yyyy")} - {format(weekEnd, "MMM d, yyyy")}
        </div>
        {appointmentsLoading && (
          <span className="text-sm text-muted-foreground">Loading appointments...</span>
        )}
        {nextUpcomingAppointment && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              const aptDate = parseISO(nextUpcomingAppointment.appointment_date);
              setSelectedDate(aptDate);
            }}
            className="text-xs"
          >
            Jump to Next Appointment ({format(parseISO(nextUpcomingAppointment.appointment_date), "MMM d, yyyy")})
          </Button>
        )}
      </div>

      <div className="grid grid-cols-7 gap-4">
        {weekDays.map((day) => {
          const dayAppointments = getAppointmentsForDate(day);
          const isToday = isSameDay(day, todayDate);

          return (
            <Card key={day.toISOString()} className={isToday ? "border-primary" : ""}>
              <CardHeader>
                <CardTitle className="text-lg">
                  {format(day, "EEE")}
                </CardTitle>
                <CardDescription>
                  {format(day, "MMM d, yyyy")}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {dayAppointments.length > 0 ? (
                    dayAppointments.map((appointment) => {
                      const provider = providers?.find((p) => p.id === appointment.provider_id);
                      return (
                        <div
                          key={appointment.id}
                          className="p-2 bg-muted rounded text-sm cursor-pointer hover:bg-muted/80 transition-colors"
                          onClick={() => router.push(`/appointments/${appointment.id}`)}
                        >
                          <div className="font-medium">
                            {format(parseISO(`${appointment.appointment_date}T${appointment.appointment_time}`), "h:mm a")}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {appointment.patient_name}
                          </div>
                          {provider && (
                            <Badge variant="outline" className="text-xs mt-1">
                              {provider.name}
                            </Badge>
                          )}
                        </div>
                      );
                    })
                  ) : (
                    <p className="text-xs text-muted-foreground">No appointments</p>
                  )}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </main>
  );
}

