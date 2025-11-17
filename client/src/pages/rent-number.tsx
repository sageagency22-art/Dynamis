import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { isUnauthorizedError } from "@/lib/authUtils";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Phone, CheckCircle2, Calendar, Euro } from "lucide-react";
import type { Number as PhoneNumber, Agent, Organization } from "@shared/schema";

export default function RentNumber() {
  const { toast } = useToast();
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const [selectedNumber, setSelectedNumber] = useState<PhoneNumber | null>(null);
  const [durationMonths, setDurationMonths] = useState<number>(1);
  const [selectedAgentId, setSelectedAgentId] = useState<string>("");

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

  const { data: poolNumbers, isLoading: poolLoading } = useQuery<PhoneNumber[]>({
    queryKey: ["/api/numbers/pool"],
    enabled: isAuthenticated,
  });

  const { data: agents } = useQuery<Agent[]>({
    queryKey: ["/api/agents"],
    enabled: isAuthenticated,
  });

  const { data: organization } = useQuery<Organization>({
    queryKey: ["/api/organization"],
    enabled: isAuthenticated,
  });

  const rentNumberMutation = useMutation({
    mutationFn: async ({ id, durationMonths, agentId }: { id: string; durationMonths: number; agentId?: string }) => {
      return await apiRequest("POST", `/api/numbers/rent/${id}`, { durationMonths, agentId });
    },
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ["/api/numbers/pool"] });
      queryClient.invalidateQueries({ queryKey: ["/api/numbers"] });
      queryClient.invalidateQueries({ queryKey: ["/api/organization"] });
      setSelectedNumber(null);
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

  const handleRent = () => {
    if (!selectedNumber) return;
    rentNumberMutation.mutate({
      id: selectedNumber.id,
      durationMonths,
      agentId: selectedAgentId || undefined,
    });
  };

  const totalCost = selectedNumber ? (selectedNumber.rentalPricePerMonth || 2) * durationMonths : 0;

  if (authLoading || !isAuthenticated) {
    return (
      <div className="p-8">
        <div className="max-w-7xl mx-auto">
          <div className="mb-8">
            <Skeleton className="h-9 w-64 mb-2" />
            <Skeleton className="h-4 w-96" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(6)].map((_, i) => (
              <Card key={i}>
                <CardHeader>
                  <Skeleton className="h-6 w-32 mb-2" />
                  <Skeleton className="h-4 w-20" />
                </CardHeader>
                <CardContent>
                  <Skeleton className="h-20 w-full" />
                </CardContent>
                <CardFooter>
                  <Skeleton className="h-9 w-full" />
                </CardFooter>
              </Card>
            ))}
          </div>
        </div>
      </div>
    );
  }

  const availableNumbers = poolNumbers?.filter(n => n.status === "available") || [];

  return (
    <div className="p-8">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-semibold">Louer un numéro</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Louez un numéro de téléphone pour vos agents vocaux. €2/mois par numéro.
          </p>
          {organization && (
            <div className="mt-4 flex items-center gap-2">
              <Badge variant="outline" className="text-base px-3 py-1">
                Solde: €{organization.balance.toFixed(2)}
              </Badge>
            </div>
          )}
        </div>

        {poolLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(6)].map((_, i) => (
              <Card key={i}>
                <CardHeader>
                  <Skeleton className="h-6 w-32 mb-2" />
                  <Skeleton className="h-4 w-20" />
                </CardHeader>
                <CardContent>
                  <Skeleton className="h-20 w-full" />
                </CardContent>
                <CardFooter>
                  <Skeleton className="h-9 w-full" />
                </CardFooter>
              </Card>
            ))}
          </div>
        ) : availableNumbers.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {availableNumbers.map((number) => (
              <Card key={number.id} data-testid={`pool-number-${number.id}`}>
                <CardHeader>
                  <div className="flex items-center gap-3 mb-2">
                    <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-primary/10">
                      <Phone className="w-5 h-5 text-primary" />
                    </div>
                    <div>
                      <CardTitle className="text-lg font-mono">{number.phoneNumber}</CardTitle>
                    </div>
                  </div>
                  <CardDescription className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-green-600" />
                    Disponible
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex items-baseline gap-2">
                    <span className="text-2xl font-semibold">€{number.rentalPricePerMonth?.toFixed(2)}</span>
                    <span className="text-sm text-muted-foreground">/mois</span>
                  </div>
                  <div className="space-y-1 text-sm">
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">Mode:</span>
                      <Badge variant="secondary">{number.mode}</Badge>
                    </div>
                  </div>
                </CardContent>
                <CardFooter>
                  <Button
                    className="w-full"
                    onClick={() => setSelectedNumber(number)}
                    data-testid={`button-rent-${number.id}`}
                  >
                    Louer ce numéro
                  </Button>
                </CardFooter>
              </Card>
            ))}
          </div>
        ) : (
          <div className="text-center py-20">
            <div className="flex items-center justify-center w-20 h-20 rounded-full bg-muted mx-auto mb-6">
              <Phone className="w-10 h-10 text-muted-foreground" />
            </div>
            <h3 className="text-xl font-semibold mb-2">Aucun numéro disponible</h3>
            <p className="text-muted-foreground mb-6 max-w-md mx-auto">
              Tous les numéros sont actuellement loués. Revenez plus tard ou contactez le support.
            </p>
          </div>
        )}
      </div>

      <Dialog open={!!selectedNumber} onOpenChange={(open) => !open && setSelectedNumber(null)}>
        <DialogContent data-testid="dialog-rent-number">
          <DialogHeader>
            <DialogTitle>Louer un numéro</DialogTitle>
            <DialogDescription>
              Configurez la durée de location et assignez le numéro à un agent.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-6 py-4">
            <div className="space-y-2">
              <Label>Numéro sélectionné</Label>
              <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50">
                <Phone className="w-5 h-5 text-primary" />
                <span className="text-lg font-mono font-semibold">{selectedNumber?.phoneNumber}</span>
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
                  <SelectItem value="">Aucun agent</SelectItem>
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
                <span className="font-medium">€{selectedNumber?.rentalPricePerMonth?.toFixed(2)}</span>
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
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setSelectedNumber(null)}
              disabled={rentNumberMutation.isPending}
              data-testid="button-cancel-rent"
            >
              Annuler
            </Button>
            <Button
              onClick={handleRent}
              disabled={rentNumberMutation.isPending || (organization && organization.balance < totalCost)}
              data-testid="button-confirm-rent"
            >
              {rentNumberMutation.isPending ? "Location en cours..." : "Confirmer la location"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
