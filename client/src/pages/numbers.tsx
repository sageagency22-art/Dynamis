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
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Phone, Plus, Calendar, Unlock, ShoppingCart, Euro, CheckCircle2 } from "lucide-react";
import type { Number as PhoneNumber, Agent, Organization } from "@shared/schema";

export default function Numbers() {
  const { toast } = useToast();
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const [showRentDialog, setShowRentDialog] = useState(false);
  const [selectedPoolNumber, setSelectedPoolNumber] = useState<PhoneNumber | null>(null);
  const [durationMonths, setDurationMonths] = useState<number>(1);
  const [selectedAgentId, setSelectedAgentId] = useState<string>("none");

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

  const { data: poolNumbers, isLoading: poolLoading } = useQuery<PhoneNumber[]>({
    queryKey: ["/api/numbers/pool"],
    enabled: isAuthenticated,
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

  const rentNumberMutation = useMutation({
    mutationFn: async ({ id, durationMonths, agentId }: { id: string; durationMonths: number; agentId?: string }) => {
      return await apiRequest("POST", `/api/numbers/rent/${id}`, { durationMonths, agentId });
    },
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ["/api/numbers/pool"] });
      queryClient.invalidateQueries({ queryKey: ["/api/numbers"] });
      queryClient.invalidateQueries({ queryKey: ["/api/organization"] });
      setSelectedPoolNumber(null);
      setShowRentDialog(false);
      setSelectedAgentId("none");
      setDurationMonths(1);
      toast({
        title: "Numéro loué avec succès",
        description: `Loué jusqu'au ${new Date(data.rentedUntil).toLocaleDateString()}. Montant: €${data.charged.toFixed(2)}`,
      });
    },
    onError: (error: any) => {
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
        description: error.message || "Impossible de louer le numéro.",
        variant: "destructive",
      });
    },
  });

  const handleOpenRentDialog = () => {
    setShowRentDialog(true);
  };

  const handleSelectNumberToRent = (number: PhoneNumber) => {
    setSelectedPoolNumber(number);
  };

  const handleRent = () => {
    if (!selectedPoolNumber) return;
    rentNumberMutation.mutate({
      id: selectedPoolNumber.id,
      durationMonths,
      agentId: selectedAgentId === "none" ? undefined : selectedAgentId,
    });
  };

  const availablePoolNumbers = poolNumbers?.filter(n => n.status === "available") || [];
  const totalCost = selectedPoolNumber ? (selectedPoolNumber.rentalPricePerMonth || 2) * durationMonths : 0;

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
        <div className="flex items-center justify-between mb-8 flex-wrap gap-4">
          <div>
            <h1 className="text-3xl font-semibold">Numéros de téléphone</h1>
            <p className="text-sm text-muted-foreground mt-1">
              Gérez vos numéros Twilio et assignez-les à des agents
            </p>
            {organization && (
              <Badge variant="outline" className="mt-3">
                Solde: €{organization.balance.toFixed(2)}
              </Badge>
            )}
          </div>
          <div className="flex gap-2">
            <Button
              onClick={handleOpenRentDialog}
              variant="default"
              data-testid="button-rent-number"
            >
              <ShoppingCart className="w-4 h-4" />
              Louer un numéro
            </Button>
            <Button
              onClick={() => createNumberMutation.mutate()}
              disabled={createNumberMutation.isPending}
              variant="outline"
              data-testid="button-add-number"
            >
              <Plus className="w-4 h-4" />
              {createNumberMutation.isPending ? "Création..." : "Ajouter un numéro"}
            </Button>
          </div>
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
              Louez ou ajoutez votre premier numéro Twilio pour commencer à recevoir des appels.
            </p>
            <div className="flex gap-2 justify-center">
              <Button
                onClick={handleOpenRentDialog}
                data-testid="button-rent-first-number"
              >
                <ShoppingCart className="w-4 h-4" />
                Louer un numéro
              </Button>
              <Button
                onClick={() => createNumberMutation.mutate()}
                disabled={createNumberMutation.isPending}
                variant="outline"
                data-testid="button-add-first-number"
              >
                <Plus className="w-4 h-4" />
                Ajouter mon premier numéro
              </Button>
            </div>
          </div>
        )}
      </div>

      <Dialog open={showRentDialog} onOpenChange={setShowRentDialog}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto" data-testid="dialog-rent-number">
          <DialogHeader>
            <DialogTitle>Louer un numéro de téléphone</DialogTitle>
            <DialogDescription>
              Sélectionnez un numéro disponible dans notre pool. €2/mois par numéro.
            </DialogDescription>
          </DialogHeader>

          {!selectedPoolNumber ? (
            <div className="py-4">
              {poolLoading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {[...Array(4)].map((_, i) => (
                    <Skeleton key={i} className="h-32 w-full" />
                  ))}
                </div>
              ) : availablePoolNumbers.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {availablePoolNumbers.map((number) => (
                    <Card
                      key={number.id}
                      className="cursor-pointer hover-elevate transition-all"
                      onClick={() => handleSelectNumberToRent(number)}
                      data-testid={`pool-number-${number.id}`}
                    >
                      <CardHeader>
                        <div className="flex items-center gap-3">
                          <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-primary/10">
                            <Phone className="w-5 h-5 text-primary" />
                          </div>
                          <div>
                            <CardTitle className="text-lg font-mono">{number.phoneNumber}</CardTitle>
                            <div className="flex items-center gap-2 mt-1">
                              <CheckCircle2 className="w-4 h-4 text-green-600" />
                              <span className="text-sm text-muted-foreground">Disponible</span>
                            </div>
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent>
                        <div className="flex items-baseline gap-2">
                          <span className="text-2xl font-semibold">€{number.rentalPricePerMonth?.toFixed(2)}</span>
                          <span className="text-sm text-muted-foreground">/mois</span>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12">
                  <p className="text-muted-foreground">Aucun numéro disponible pour le moment.</p>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-6 py-4">
              <div className="space-y-2">
                <Label>Numéro sélectionné</Label>
                <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                  <div className="flex items-center gap-3">
                    <Phone className="w-5 h-5 text-primary" />
                    <span className="text-lg font-mono font-semibold">{selectedPoolNumber.phoneNumber}</span>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setSelectedPoolNumber(null)}
                  >
                    Changer
                  </Button>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="duration">Durée de location</Label>
                <Select value={durationMonths.toString()} onValueChange={(v) => setDurationMonths(parseInt(v))}>
                  <SelectTrigger id="duration" data-testid="select-duration">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1">1 mois</SelectItem>
                    <SelectItem value="3">3 mois</SelectItem>
                    <SelectItem value="6">6 mois</SelectItem>
                    <SelectItem value="12">12 mois</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="agent">Agent assigné (optionnel)</Label>
                <Select value={selectedAgentId} onValueChange={setSelectedAgentId}>
                  <SelectTrigger id="agent" data-testid="select-agent">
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

              <div className="rounded-lg border p-4 space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Prix mensuel:</span>
                  <span className="font-medium">€{selectedPoolNumber.rentalPricePerMonth?.toFixed(2)}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Durée:</span>
                  <span className="font-medium">{durationMonths} mois</span>
                </div>
                <div className="h-px bg-border my-2" />
                <div className="flex items-center justify-between">
                  <span className="font-semibold">Total:</span>
                  <div className="flex items-baseline gap-1">
                    <Euro className="w-4 h-4" />
                    <span className="text-2xl font-bold">{totalCost.toFixed(2)}</span>
                  </div>
                </div>
                {organization && organization.balance < totalCost && (
                  <div className="mt-3 p-3 rounded-md bg-destructive/10 border border-destructive/20">
                    <p className="text-sm text-destructive font-medium">
                      Solde insuffisant. Rechargez votre compte.
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setShowRentDialog(false);
                setSelectedPoolNumber(null);
                setSelectedAgentId("none");
                setDurationMonths(1);
              }}
              disabled={rentNumberMutation.isPending}
              data-testid="button-cancel-rent"
            >
              Annuler
            </Button>
            {selectedPoolNumber && (
              <Button
                onClick={handleRent}
                disabled={rentNumberMutation.isPending || (organization && organization.balance < totalCost)}
                data-testid="button-confirm-rent"
              >
                {rentNumberMutation.isPending ? "Location en cours..." : "Confirmer la location"}
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
