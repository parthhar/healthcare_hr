"use client";

/**
 * Provider card component
 */
import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { AvailabilityForm } from "@/components/providers/availability-form";
import type { Provider } from "@/lib/api/types";
import Link from "next/link";
import { Clock } from "lucide-react";

interface ProviderCardProps {
  provider: Provider;
}

export function ProviderCard({ provider }: ProviderCardProps) {
  const [showAvailabilityDialog, setShowAvailabilityDialog] = useState(false);

  const handleAvailabilityClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setShowAvailabilityDialog(true);
  };

  return (
    <>
      <Link href={`/providers/${provider.id}`}>
        <Card className="hover:shadow-lg transition-shadow cursor-pointer">
          <CardHeader>
            <div className="flex items-start justify-between">
              <div>
                <CardTitle>{provider.name}</CardTitle>
                <CardDescription>{provider.email}</CardDescription>
              </div>
              {provider.is_active ? (
                <Badge variant="default">Active</Badge>
              ) : (
                <Badge variant="secondary">Inactive</Badge>
              )}
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div>
                <Badge variant="outline">{provider.specialty}</Badge>
              </div>
              {provider.phone && (
                <p className="text-sm text-muted-foreground">Phone: {provider.phone}</p>
              )}
              {provider.bio && (
                <p className="text-sm text-muted-foreground line-clamp-2">{provider.bio}</p>
              )}
              <div className="pt-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleAvailabilityClick}
                  className="w-full"
                >
                  <Clock className="h-4 w-4 mr-2" />
                  Manage Availability
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </Link>

      <Dialog open={showAvailabilityDialog} onOpenChange={setShowAvailabilityDialog}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Manage Provider Availability</DialogTitle>
            <DialogDescription>
              Set the working hours for {provider.name}
            </DialogDescription>
          </DialogHeader>
          <AvailabilityForm
            providerId={provider.id}
            providerName={provider.name}
            onSuccess={() => {
              // Dialog stays open so user can continue managing
            }}
          />
        </DialogContent>
      </Dialog>
    </>
  );
}

