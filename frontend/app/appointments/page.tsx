"use client";

/**
 * Appointments list page
 */
import { useState } from "react";
import { useAppointments, useProviders } from "@/lib/hooks";
import { AppointmentCard } from "@/components/appointments/appointment-card";
import { AppointmentForm } from "@/components/appointments/appointment-form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { format } from "date-fns";
import type { AppointmentFilterStatus } from "@/lib/api/types";

const statusOptions: { value: AppointmentFilterStatus | "all"; label: string }[] = [
  { value: "all", label: "All Statuses" },
  { value: "upcoming", label: "Upcoming" },
  { value: "occurred", label: "Occurred" },
  { value: "cancelled", label: "Cancelled" },
];

export default function AppointmentsPage() {
  const [providerFilter, setProviderFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<AppointmentFilterStatus | "all">("all");
  const [startDate, setStartDate] = useState<string>("");
  const [endDate, setEndDate] = useState<string>("");
  const [showCreateForm, setShowCreateForm] = useState(false);

  const { data: providers } = useProviders({ is_active: true, limit: 100 });
  const { data: appointments, isLoading } = useAppointments({
    provider_id: providerFilter !== "all" ? providerFilter : undefined,
    status: statusFilter !== "all" ? statusFilter : undefined,
    start_date: startDate || undefined,
    end_date: endDate || undefined,
    limit: 100,
  });

  return (
    <main className="container mx-auto py-8 px-4">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-bold mb-2">Appointments</h1>
          <p className="text-muted-foreground">Manage and view all appointments</p>
        </div>
        <Dialog open={showCreateForm} onOpenChange={setShowCreateForm}>
          <DialogTrigger asChild>
            <Button>Create Appointment</Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Create New Appointment</DialogTitle>
              <DialogDescription>
                Fill in the details to create a new appointment
              </DialogDescription>
            </DialogHeader>
            <AppointmentForm
              onSuccess={() => {
                setShowCreateForm(false);
              }}
            />
          </DialogContent>
        </Dialog>
      </div>

      <div className="mb-6 grid grid-cols-1 md:grid-cols-4 gap-4">
        <Select value={providerFilter} onValueChange={setProviderFilter}>
          <SelectTrigger>
            <SelectValue placeholder="All Providers" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Providers</SelectItem>
            {providers?.map((provider) => (
              <SelectItem key={provider.id} value={provider.id}>
                {provider.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as AppointmentFilterStatus | "all")}>
          <SelectTrigger>
            <SelectValue placeholder="All Statuses" />
          </SelectTrigger>
          <SelectContent>
            {statusOptions.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Input
          type="date"
          placeholder="Start Date"
          value={startDate}
          onChange={(e) => setStartDate(e.target.value)}
        />

        <Input
          type="date"
          placeholder="End Date"
          value={endDate}
          onChange={(e) => setEndDate(e.target.value)}
        />
      </div>

      {isLoading ? (
        <p className="text-muted-foreground">Loading appointments...</p>
      ) : appointments && appointments.length > 0 ? (
        <div className="space-y-4">
          {appointments.map((appointment) => (
            <AppointmentCard key={appointment.id} appointment={appointment} />
          ))}
        </div>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>No Appointments Found</CardTitle>
            <CardDescription>
              {providerFilter !== "all" || statusFilter !== "all" || startDate || endDate
                ? "Try adjusting your filters"
                : "No appointments have been created yet"}
            </CardDescription>
          </CardHeader>
        </Card>
      )}
    </main>
  );
}

