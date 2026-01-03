"use client";

/**
 * Availability management form component
 */
import { useState } from "react";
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
import { Checkbox } from "@/components/ui/checkbox";
import {
  useProviderAvailability,
  useCreateAvailability,
  useUpdateAvailability,
  useDeleteAvailability,
} from "@/lib/hooks";
import type { Availability, AvailabilityCreate, AvailabilityUpdate } from "@/lib/api/types";
import { format } from "date-fns";
import { Trash2 } from "lucide-react";

const availabilitySchema = z.object({
  day_of_week: z.number().min(0).max(6),
  start_time: z.string().min(1, "Start time is required"),
  end_time: z.string().min(1, "End time is required"),
  is_active: z.boolean().default(true),
});

type AvailabilityFormValues = z.infer<typeof availabilitySchema>;

interface AvailabilityFormProps {
  providerId: string;
  providerName: string;
  onSuccess?: () => void;
}

const DAYS_OF_WEEK = [
  { value: 0, label: "Monday" },
  { value: 1, label: "Tuesday" },
  { value: 2, label: "Wednesday" },
  { value: 3, label: "Thursday" },
  { value: 4, label: "Friday" },
  { value: 5, label: "Saturday" },
  { value: 6, label: "Sunday" },
];

export function AvailabilityForm({ providerId, providerName, onSuccess }: AvailabilityFormProps) {
  const { data: availabilities, isLoading } = useProviderAvailability(providerId);
  const createAvailability = useCreateAvailability();
  const updateAvailability = useUpdateAvailability();
  const deleteAvailability = useDeleteAvailability();

  const form = useForm<AvailabilityFormValues>({
    resolver: zodResolver(availabilitySchema),
    defaultValues: {
      day_of_week: 0,
      start_time: "09:00",
      end_time: "17:00",
      is_active: true,
    },
  });

  const onSubmit = async (data: AvailabilityFormValues) => {
    // Convert time to HH:MM:SS format if needed
    let startTime = data.start_time;
    let endTime = data.end_time;
    
    if (startTime.split(":").length === 2) {
      startTime = `${startTime}:00`;
    }
    if (endTime.split(":").length === 2) {
      endTime = `${endTime}:00`;
    }

    const availabilityData: AvailabilityCreate = {
      provider_id: providerId,
      day_of_week: data.day_of_week,
      start_time: startTime,
      end_time: endTime,
      is_active: data.is_active,
    };

    try {
      await createAvailability.mutateAsync(availabilityData);
      form.reset();
      onSuccess?.();
    } catch (error) {
      console.error("Error creating availability:", error);
    }
  };

  const handleToggleActive = async (availability: Availability) => {
    const updateData: AvailabilityUpdate = {
      is_active: !availability.is_active,
    };

    try {
      await updateAvailability.mutateAsync({
        providerId,
        availabilityId: availability.id,
        data: updateData,
      });
    } catch (error) {
      console.error("Error updating availability:", error);
    }
  };

  const handleDelete = async (availability: Availability) => {
    if (!confirm(`Are you sure you want to delete this availability slot?`)) {
      return;
    }

    try {
      await deleteAvailability.mutateAsync({
        providerId,
        availabilityId: availability.id,
      });
    } catch (error) {
      console.error("Error deleting availability:", error);
    }
  };

  const formatTime = (timeString: string) => {
    // Handle both HH:MM:SS and HH:MM formats
    const [hours, minutes] = timeString.split(":").map(Number);
    const time = new Date();
    time.setHours(hours, minutes, 0);
    return format(time, "h:mm a");
  };

  const getDayLabel = (dayOfWeek: number) => {
    return DAYS_OF_WEEK.find((d) => d.value === dayOfWeek)?.label || "Unknown";
  };

  // Group availabilities by day of week
  const availabilitiesByDay = availabilities?.reduce((acc, avail) => {
    if (!acc[avail.day_of_week]) {
      acc[avail.day_of_week] = [];
    }
    acc[avail.day_of_week].push(avail);
    return acc;
  }, {} as Record<number, Availability[]>) || {};

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold mb-2">Manage Availability for {providerName}</h3>
        <p className="text-sm text-muted-foreground mb-4">
          Set the weekly work hours for this provider. Patients can only book appointments during these times.
        </p>
      </div>

      {/* Add new availability */}
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 border rounded-lg p-4">
          <h4 className="font-medium">Add New Availability Slot</h4>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <FormField
              control={form.control}
              name="day_of_week"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Day of Week</FormLabel>
                  <Select
                    onValueChange={(value) => field.onChange(parseInt(value, 10))}
                    value={field.value?.toString()}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select day" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {DAYS_OF_WEEK.map((day) => (
                        <SelectItem key={day.value} value={day.value.toString()}>
                          {day.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="start_time"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Start Time</FormLabel>
                  <FormControl>
                    <Input type="time" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="end_time"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>End Time</FormLabel>
                  <FormControl>
                    <Input type="time" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="is_active"
              render={({ field }) => (
                <FormItem className="flex flex-col justify-end">
                  <div className="flex items-center space-x-2">
                    <FormControl>
                      <Checkbox
                        checked={field.value}
                        onCheckedChange={field.onChange}
                      />
                    </FormControl>
                    <FormLabel className="!mt-0">Active</FormLabel>
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <Button type="submit" disabled={createAvailability.isPending}>
            {createAvailability.isPending ? "Adding..." : "Add Availability"}
          </Button>
        </form>
      </Form>

      {/* List existing availabilities */}
      <div className="space-y-4">
        <h4 className="font-medium">Current Availability Schedule</h4>
        {isLoading ? (
          <p className="text-sm text-muted-foreground">Loading availability...</p>
        ) : availabilities && availabilities.length > 0 ? (
          <div className="space-y-4">
            {DAYS_OF_WEEK.map((day) => {
              const dayAvailabilities = availabilitiesByDay[day.value] || [];
              if (dayAvailabilities.length === 0) {
                return null;
              }

              return (
                <div key={day.value} className="border rounded-lg p-4">
                  <h5 className="font-medium mb-3">{day.label}</h5>
                  <div className="space-y-2">
                    {dayAvailabilities.map((availability) => (
                      <div
                        key={availability.id}
                        className="flex items-center justify-between p-3 bg-muted rounded-md"
                      >
                        <div className="flex items-center gap-4">
                          <div>
                            <span className="font-medium">
                              {formatTime(availability.start_time)} - {formatTime(availability.end_time)}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                      <Checkbox
                        checked={availability.is_active}
                        onCheckedChange={() => handleToggleActive(availability)}
                        disabled={updateAvailability.isPending}
                      />
                            <span className="text-sm text-muted-foreground">
                              {availability.is_active ? "Active" : "Inactive"}
                            </span>
                          </div>
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDelete(availability)}
                          disabled={deleteAvailability.isPending}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">
            No availability slots have been set. Add one above to get started.
          </p>
        )}
      </div>
    </div>
  );
}

