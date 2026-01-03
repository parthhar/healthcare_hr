"use client";

/**
 * Providers list page
 */
import { useState } from "react";
import { useProviders } from "@/lib/hooks";
import { ProviderCard } from "@/components/providers/provider-card";
import { ProviderForm } from "@/components/providers/provider-form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

export default function ProvidersPage() {
  const [specialtyFilter, setSpecialtyFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [showCreateForm, setShowCreateForm] = useState(false);

  const { data: providers, isLoading } = useProviders({
    is_active: true,
    limit: 100,
  });

  // Get unique specialties
  const specialties = Array.from(
    new Set(providers?.map((p) => p.specialty) || [])
  ).sort();

  // Filter providers
  const filteredProviders = providers?.filter((provider) => {
    const matchesSpecialty = specialtyFilter === "all" || provider.specialty === specialtyFilter;
    const matchesSearch =
      !searchQuery ||
      provider.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      provider.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      provider.specialty.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesSpecialty && matchesSearch;
  });

  return (
    <main className="container mx-auto py-8 px-4">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-bold mb-2">Providers</h1>
          <p className="text-muted-foreground">Browse and manage healthcare providers</p>
        </div>
        <Dialog open={showCreateForm} onOpenChange={setShowCreateForm}>
          <DialogTrigger asChild>
            <Button>Create Provider</Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Create New Provider</DialogTitle>
              <DialogDescription>
                Fill in the details to add a new healthcare provider
              </DialogDescription>
            </DialogHeader>
            <ProviderForm
              onSuccess={() => {
                setShowCreateForm(false);
              }}
            />
          </DialogContent>
        </Dialog>
      </div>

      <div className="mb-6 flex flex-col sm:flex-row gap-4">
        <Input
          placeholder="Search providers..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="flex-1"
        />
        <Select value={specialtyFilter} onValueChange={setSpecialtyFilter}>
          <SelectTrigger className="w-full sm:w-[200px]">
            <SelectValue placeholder="All Specialties" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Specialties</SelectItem>
            {specialties.map((specialty) => (
              <SelectItem key={specialty} value={specialty}>
                {specialty}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <p className="text-muted-foreground">Loading providers...</p>
      ) : filteredProviders && filteredProviders.length > 0 ? (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filteredProviders.map((provider) => (
            <ProviderCard key={provider.id} provider={provider} />
          ))}
        </div>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>No Providers Found</CardTitle>
            <CardDescription>
              {searchQuery || specialtyFilter !== "all"
                ? "Try adjusting your search or filter criteria"
                : "No providers are currently available"}
            </CardDescription>
          </CardHeader>
        </Card>
      )}
    </main>
  );
}

