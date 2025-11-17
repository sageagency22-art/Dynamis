import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { isUnauthorizedError } from "@/lib/authUtils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Phone, Plus, Calendar, Unlock } from "lucide-react";
import type { Number as PhoneNumber, Agent, Organization } from "@shared/schema";

export default function Numbers() {
  const { toast } = useToast();
  const { isAuthenticated, isLoading: authLoading } = useAuth();

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      toast({
        title: "Non authentifié",
        description: "Connexion en cours...",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/api/login";
      }, 500);
    }
  }, [isAuthenticated, authLoading, toast]);

  const { data: numbers, isLoading: numbersLoading } = useQuery<PhoneNumber[]>({
    queryKey: ["/api/numbers"],
  });

  const { data: agents } = useQuery<Agent[]>({
    queryKey: ["/api/agents"],
  });

  const { data: organization } = useQuery<Organization>({
    queryKey: ["/api/organization"],
  });

  const createNumberMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest("POST", "/api/numbers", {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/numbers"] });
      toast({
        title: "Numéro créé",
        description: "Un nouveau numéro a été généré.",
      });
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Non autorisé",
          description: "Reconnexion en cours...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Erreur",
        description: "Impossible de créer le numéro.",
        variant: "destructive",
      });
    },
  });

  const updateNumberMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<PhoneNumber> }) => {
      return await apiRequest("PATCH", `/api/numbers/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/numbers"] });
      toast({
        title: "Numéro mis à jour",
        description: "Les modifications ont été enregistrées.",
      });
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Non autorisé",
          description: "Reconnexion en cours...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Erreur",
        description: "Impossible de mettre à jour le numéro.",
        variant: "destructive",
      });
    },
  });

  const releaseNumberMutation = useMutation({
    mutationFn: async (id: string) => {
      return await apiRequest("POST", `/api/numbers/release/${id}`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/numbers"] });
      queryClient.invalidateQueries({ queryKey: ["/api/numbers/pool"] });
      toast({
        title: "Numéro libéré",
        description: "Le numéro a été retourné au pool.",
      });
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Non autorisé",
          description: "Reconnexion en cours...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Erreur",
        description: "Impossible de libérer le numéro.",
        variant: "destructive",
      });
    },
  });

  if (authLoading || !isAuthenticated) {
    return (
      <div className="p-8">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center justify-between mb-8">
            <div>
              <Skeleton className="h-9 w-64 mb-2" />
              <Skeleton className="h-4 w-96" />
            </div>
            <Skeleton className="h-9 w-40" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(6)].map((_, i) => (
              <Card key={i}>
                <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-3">
                  <div className="flex items-center gap-3">
                    <Skeleton className="h-10 w-10 rounded" />
                    <div className="space-y-2">
                      <Skeleton className="h-5 w-32" />
                      <Skeleton className="h-3 w-20" />
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="space-y-2">
                    <Skeleton className="h-3 w-20" />
                    <Skeleton className="h-10 w-full" />
                  </div>
                  <Skeleton className="h-9 w-full" />
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-8">
      <div className="max-w-7xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-semibold">Numéros de téléphone</h1>
            <p className="text-sm text-muted-foreground mt-1">
              Gérez vos numéros Twilio et assignez-les à des agents
            </p>
          </div>
          <Button
            onClick={() => createNumberMutation.mutate()}
            disabled={createNumberMutation.isPending}
            data-testid="button-add-number"
          >
            <Plus className="w-4 h-4" />
            {createNumberMutation.isPending ? "Création..." : "Ajouter un numéro"}
          </Button>
        </div>

        {numbersLoading ? (
          <div className="space-y-4">
            {[...Array(3)].map((_, i) => (
              <Skeleton key={i} className="h-32 w-full" />
            ))}
          </div>
        ) : numbers && numbers.length > 0 ? (
          <div className="space-y-4">
            {numbers.map((number) => (
              <Card key={number.id} data-testid={`number-card-${number.id}`}>
                <CardHeader>
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <CardTitle className="text-xl font-mono">{number.phoneNumber}</CardTitle>
                    <div className="flex items-center gap-2 flex-wrap">
                      {number.isPoolNumber && (
                        <Badge variant="outline">
                          {number.status === "rented" ? "Loué" : "Pool"}
                        </Badge>
                      )}
                      <Badge variant={number.agentId ? "default" : "secondary"}>
                        {number.agentId ? "Assigné" : "Non assigné"}
                      </Badge>
                    </div>
                  </div>
                  {number.isPoolNumber && number.rentedUntil && (
                    <div className="flex items-center gap-2 mt-2 text-sm text-muted-foreground">
                      <Calendar className="w-4 h-4" />
                      <span>
                        Loué jusqu'au {new Date(number.rentedUntil).toLocaleDateString()}
                      </span>
                    </div>
                  )}
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Mode</label>
                      <Select
                        defaultValue={number.mode || "inbound"}
                        onValueChange={(value) =>
                          updateNumberMutation.mutate({ id: number.id, data: { mode: value as any } })
                        }
                      >
                        <SelectTrigger data-testid={`select-mode-${number.id}`}>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="inbound">Entrant</SelectItem>
                          <SelectItem value="outbound">Sortant</SelectItem>
                          <SelectItem value="both">Les deux</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <label className="text-sm font-medium">Agent assigné</label>
                      <Select
                        value={number.agentId || "none"}
                        onValueChange={(value) =>
                          updateNumberMutation.mutate({
                            id: number.id,
                            data: { agentId: value === "none" ? null : value },
                          })
                        }
                      >
                        <SelectTrigger data-testid={`select-agent-${number.id}`}>
                          <SelectValue placeholder="Sélectionner un agent" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">Aucun agent</SelectItem>
                          {agents?.map((agent) => (
                            <SelectItem key={agent.id} value={agent.id}>
                              {agent.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  {number.isPoolNumber && 
                   number.status === "rented" && 
                   organization && 
                   number.organizationId === organization.id && (
                    <div className="pt-2 border-t">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => releaseNumberMutation.mutate(number.id)}
                        disabled={releaseNumberMutation.isPending}
                        data-testid={`button-release-${number.id}`}
                      >
                        <Unlock className="w-4 h-4" />
                        Libérer le numéro
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <div className="text-center py-20">
            <div className="flex items-center justify-center w-20 h-20 rounded-full bg-muted mx-auto mb-6">
              <Phone className="w-10 h-10 text-muted-foreground" />
            </div>
            <h3 className="text-xl font-semibold mb-2">Aucun numéro configuré</h3>
            <p className="text-muted-foreground mb-6 max-w-md mx-auto">
              Ajoutez votre premier numéro Twilio pour commencer à recevoir des appels.
            </p>
            <Button
              onClick={() => createNumberMutation.mutate()}
              disabled={createNumberMutation.isPending}
              data-testid="button-add-first-number"
            >
              <Plus className="w-4 h-4" />
              Ajouter mon premier numéro
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
