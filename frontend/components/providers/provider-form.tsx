"use client";

/**
 * Provider form component for creating new providers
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
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { useCreateProvider } from "@/lib/hooks";
import type { ProviderCreate } from "@/lib/api/types";

const providerSchema = z.object({
  name: z.string().min(1, "Provider name is required").max(255, "Name is too long"),
  email: z.string().email("Invalid email address"),
  phone: z.string().optional(),
  specialty: z.string().min(1, "Specialty is required").max(100, "Specialty is too long"),
  license_number: z.string().optional(),
  bio: z.string().optional(),
  is_active: z.boolean().default(true),
});

type ProviderFormValues = z.infer<typeof providerSchema>;

interface ProviderFormProps {
  onSuccess?: () => void;
}

export function ProviderForm({ onSuccess }: ProviderFormProps) {
  const createProvider = useCreateProvider();

  const form = useForm<ProviderFormValues>({
    resolver: zodResolver(providerSchema),
    defaultValues: {
      is_active: true,
    },
  });

  const onSubmit = async (data: ProviderFormValues) => {
    const providerData: ProviderCreate = {
      name: data.name,
      email: data.email,
      phone: data.phone || undefined,
      specialty: data.specialty,
      license_number: data.license_number || undefined,
      bio: data.bio || undefined,
      is_active: data.is_active,
    };

    try {
      await createProvider.mutateAsync(providerData);
      form.reset();
      onSuccess?.();
    } catch (error) {
      // Error handling is done in the mutation
    }
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Provider Name</FormLabel>
              <FormControl>
                <Input placeholder="Dr. Jane Smith" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Email</FormLabel>
              <FormControl>
                <Input type="email" placeholder="jane.smith@example.com" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="phone"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Phone (Optional)</FormLabel>
              <FormControl>
                <Input type="tel" placeholder="+1 (555) 123-4567" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="specialty"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Specialty</FormLabel>
              <FormControl>
                <Input placeholder="Cardiology, Pediatrics, etc." {...field} />
              </FormControl>
              <FormDescription>
                Medical specialty or area of expertise
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="license_number"
          render={({ field }) => (
            <FormItem>
              <FormLabel>License Number (Optional)</FormLabel>
              <FormControl>
                <Input placeholder="MD12345" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="bio"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Bio (Optional)</FormLabel>
              <FormControl>
                <Textarea
                  placeholder="Brief biography or professional background"
                  className="resize-none"
                  rows={4}
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="is_active"
          render={({ field }) => (
            <FormItem className="flex flex-row items-start space-x-3 space-y-0">
              <FormControl>
                <Checkbox
                  checked={field.value}
                  onCheckedChange={field.onChange}
                />
              </FormControl>
              <div className="space-y-1 leading-none">
                <FormLabel>Active Provider</FormLabel>
                <FormDescription>
                  Inactive providers won't appear in appointment booking
                </FormDescription>
              </div>
            </FormItem>
          )}
        />

        <Button type="submit" disabled={createProvider.isPending} className="w-full">
          {createProvider.isPending ? "Creating..." : "Create Provider"}
        </Button>
      </form>
    </Form>
  );
}

