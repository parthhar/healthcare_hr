"use client";

/**
 * Appointment form component
 */
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useCreateAppointment, useAvailableSlots } from "@/lib/hooks";
import { useProviders } from "@/lib/hooks";
import { format } from "date-fns";
import { useState } from "react";
import type { AppointmentCreate } from "@/lib/api/types";

const appointmentSchema = z.object({
  provider_id: z.string().uuid("Please select a provider"),
  patient_name: z.string().min(1, "Patient name is required"),
  patient_email: z.string().email("Invalid email address"),
  patient_phone: z.string().optional(),
  appointment_date: z.string().min(1, "Appointment date is required"),
  appointment_time: z.string().min(1, "Appointment time is required"),
  duration_minutes: z.number().min(15).max(240).default(30),
  reason: z.string().optional(),
  notes: z.string().optional(),
});

type AppointmentFormValues = z.infer<typeof appointmentSchema>;

interface AppointmentFormProps {
  onSuccess?: () => void;
}

export function AppointmentForm({ onSuccess }: AppointmentFormProps) {
  const { data: providers } = useProviders({ is_active: true });
  const [selectedProviderId, setSelectedProviderId] = useState<string>("");
  const [selectedDate, setSelectedDate] = useState<string>("");

  const form = useForm<AppointmentFormValues>({
    resolver: zodResolver(appointmentSchema),
    defaultValues: {
      provider_id: "",
      patient_name: "",
      patient_email: "",
      patient_phone: "",
      appointment_date: "",
      appointment_time: "",
      duration_minutes: 30,
      reason: "",
      notes: "",
    },
  });

  const durationMinutes = form.watch("duration_minutes") || 30;

  const { data: availableSlots, isLoading: slotsLoading, error: slotsError } = useAvailableSlots(
    selectedProviderId,
    selectedDate,
    durationMinutes
  );

  const createAppointment = useCreateAppointment();

  const onSubmit = async (data: AppointmentFormValues) => {
    // Ensure appointment_time is in HH:MM:SS format
    let appointmentTime = data.appointment_time;
    if (appointmentTime && !appointmentTime.includes(":")) {
      // Invalid format
      form.setError("appointment_time", {
        type: "manual",
        message: "Please select a valid time slot",
      });
      return;
    }
    
    // Ensure time is in HH:MM:SS format (add seconds if missing)
    if (appointmentTime && appointmentTime.split(":").length === 2) {
      appointmentTime = `${appointmentTime}:00`;
    }

    const appointmentData: AppointmentCreate = {
      provider_id: data.provider_id,
      patient_name: data.patient_name,
      patient_email: data.patient_email,
      patient_phone: data.patient_phone || undefined,
      appointment_date: data.appointment_date,
      appointment_time: appointmentTime,
      duration_minutes: data.duration_minutes || 30,
      reason: data.reason || undefined,
      notes: data.notes || undefined,
    };

    try {
      await createAppointment.mutateAsync(appointmentData);
      form.reset();
      setSelectedProviderId("");
      setSelectedDate("");
      onSuccess?.();
    } catch (error) {
      // Error handling is done in the mutation
      console.error("Error creating appointment:", error);
    }
  };

  return (
    <Form {...form}>
      <form 
        onSubmit={form.handleSubmit(onSubmit)} 
        className="space-y-6"
      >
        {/* Step 1: Select Provider */}
        <FormField
          control={form.control}
          name="provider_id"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Provider</FormLabel>
              <Select
                onValueChange={(value) => {
                  field.onChange(value);
                  setSelectedProviderId(value);
                  // Reset date and time when provider changes
                  form.setValue("appointment_date", "");
                  form.setValue("appointment_time", "");
                  setSelectedDate("");
                }}
                value={field.value || undefined}
              >
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Select a provider" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {providers?.map((provider) => (
                    <SelectItem key={provider.id} value={provider.id}>
                      {provider.name} - {provider.specialty}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />

        {/* Step 2: Select Date (only shown after provider is selected) */}
        {selectedProviderId && (
          <>
            <FormField
              control={form.control}
              name="appointment_date"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Appointment Date</FormLabel>
                  <FormControl>
                    <Input
                      type="date"
                      {...field}
                      onChange={(e) => {
                        field.onChange(e);
                        setSelectedDate(e.target.value);
                        // Reset time when date changes
                        form.setValue("appointment_time", "");
                      }}
                      min={format(new Date(), "yyyy-MM-dd")}
                    />
                  </FormControl>
                  <FormDescription>
                    Select a date to see available time slots
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Duration affects available slots, so show it before time slot selection */}
            <FormField
              control={form.control}
              name="duration_minutes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Duration (minutes)</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      min={15}
                      max={240}
                      step={15}
                      {...field}
                      value={field.value ?? ""}
                      onChange={(e) => {
                        const value = e.target.value;
                        field.onChange(value ? parseInt(value, 10) : 30);
                        // Reset time slot when duration changes as it affects availability
                        form.setValue("appointment_time", "");
                      }}
                    />
                  </FormControl>
                  <FormDescription>Appointment duration in minutes (15-240). Changing this will reset your time slot selection.</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
          </>
        )}

        {/* Step 3: Select Time Slot (only shown after provider and date are selected) */}
        {selectedProviderId && selectedDate && (
          <>
            {slotsLoading && (
              <div className="p-4 border rounded-md">
                <p className="text-sm text-muted-foreground">Loading available slots...</p>
              </div>
            )}
            {slotsError && (
              <div className="p-4 border border-destructive rounded-md">
                <p className="text-sm text-destructive">Error loading slots: {slotsError.message}</p>
              </div>
            )}
            {!slotsLoading && !slotsError && availableSlots && availableSlots.length === 0 && (
              <div className="p-4 border rounded-md">
                <p className="text-sm text-muted-foreground">
                  No available slots for {selectedProviderId && providers?.find(p => p.id === selectedProviderId)?.name} on this date. Please select a different date.
                </p>
              </div>
            )}
            {!slotsLoading && !slotsError && availableSlots && availableSlots.length > 0 && (
              <FormField
                control={form.control}
                name="appointment_time"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Select Time Slot</FormLabel>
                    <Select 
                      onValueChange={field.onChange} 
                      value={field.value || ""}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Choose a time slot" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {availableSlots.map((slot) => {
                          const timeStr = slot.time;
                          // Handle both HH:MM:SS and HH:MM formats
                          const [hours, minutes] = timeStr.split(":").map(Number);
                          const time = new Date();
                          time.setHours(hours, minutes, 0);
                          // Return time in HH:MM:SS format for backend
                          const timeValue = `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:00`;
                          return (
                            <SelectItem key={slot.time} value={timeValue}>
                              {format(time, "h:mm a")}
                            </SelectItem>
                          );
                        })}
                      </SelectContent>
                    </Select>
                    <FormDescription>
                      {availableSlots.length} available slot{availableSlots.length !== 1 ? 's' : ''} for this date
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}
          </>
        )}

        {/* Step 4: Patient Information (shown after timeslot is selected) */}
        {selectedProviderId && selectedDate && form.watch("appointment_time") && (
          <>
            <div className="pt-4 border-t">
              <h3 className="text-lg font-semibold mb-4">Appointment Details</h3>
            </div>

            <FormField
              control={form.control}
              name="patient_name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Patient Name</FormLabel>
                  <FormControl>
                    <Input placeholder="John Doe" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="patient_email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Patient Email</FormLabel>
                  <FormControl>
                    <Input type="email" placeholder="john@example.com" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="patient_phone"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Patient Phone (Optional)</FormLabel>
                  <FormControl>
                    <Input type="tel" placeholder="+1 (555) 123-4567" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="reason"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Reason for Visit (Optional)</FormLabel>
                  <FormControl>
                    <Textarea placeholder="Brief reason for the appointment" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="notes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Notes (Optional)</FormLabel>
                  <FormControl>
                    <Textarea placeholder="Additional notes" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <Button 
              type="submit" 
              disabled={createAppointment.isPending}
              className="w-full"
              size="lg"
            >
              {createAppointment.isPending ? "Booking..." : "Book Appointment"}
            </Button>
          </>
        )}
      </form>
    </Form>
  );
}

