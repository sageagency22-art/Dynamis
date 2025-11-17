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
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Phone, Plus, Calendar, Unlock, ShoppingCart, Euro, CheckCircle2, PhoneForwarded, Copy } from "lucide-react";
import type { Number as PhoneNumber, Agent, Organization } from "@shared/schema";

export default function Numbers() {
  const { toast } = useToast();
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const [selectedNumber, setSelectedNumber] = useState<PhoneNumber | null>(null);
  const [showRentDialog, setShowRentDialog] = useState(false);
  const [showSipTrunkDialog, setShowSipTrunkDialog] = useState(false);
  const [selectedPoolNumber, setSelectedPoolNumber] = useState<PhoneNumber | null>(null);
  const [durationMonths, setDurationMonths] = useState<number>(1);
  const [selectedAgentId, setSelectedAgentId] = useState<string>("none");
  const [forwardEnabled, setForwardEnabled] = useState(false);
  const [forwardNumber, setForwardNumber] = useState("");

  // SIP trunk form
  const [sipPhoneNumber, setSipPhoneNumber] = useState("");
  const [sipFriendlyName, setSipFriendlyName] = useState("");
  const [sipTerminationUri, setSipTerminationUri] = useState("");
  const [sipUsername, setSipUsername] = useState("");
  const [sipPassword, setSipPassword] = useState("");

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

  useEffect(() => {
    if (selectedNumber) {
      setForwardEnabled(!!selectedNumber.forwardToNumber);
      setForwardNumber(selectedNumber.forwardToNumber || "");
    }
  }, [selectedNumber]);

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
      setSelectedNumber(null);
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

  const handleUpdateNumber = (field: string, value: any) => {
    if (!selectedNumber) return;
    updateNumberMutation.mutate({
      id: selectedNumber.id,
      data: { [field]: value },
    });
  };

  const handleToggleForward = (enabled: boolean) => {
    setForwardEnabled(enabled);
    if (!enabled && selectedNumber) {
      handleUpdateNumber("forwardToNumber", null);
    }
  };

  const handleForwardNumberBlur = () => {
    if (!selectedNumber || !forwardEnabled) return;
    if (forwardNumber && forwardNumber.trim()) {
      handleUpdateNumber("forwardToNumber", forwardNumber.trim());
    } else {
      handleUpdateNumber("forwardToNumber", null);
      setForwardEnabled(false);
    }
  };

  const handleCopyNumber = (phoneNumber: string) => {
    navigator.clipboard.writeText(phoneNumber);
    toast({
      title: "Copié",
      description: "Le numéro a été copié dans le presse-papier.",
    });
  };

  const handleCreateSipTrunk = () => {
    toast({
      title: "Fonctionnalité SIP trunk",
      description: "L'intégration SIP trunk sera disponible prochainement.",
    });
    setShowSipTrunkDialog(false);
  };

  const availablePoolNumbers = poolNumbers?.filter(n => n.status === "available") || [];
  const totalCost = selectedPoolNumber ? (selectedPoolNumber.rentalPricePerMonth || 2) * durationMonths : 0;

  if (authLoading || !isAuthenticated) {
    return (
      <div className="flex flex-col h-full">
        <div className="border-b border-border p-4">
          <Skeleton className="h-7 w-32" />
        </div>
        <div className="flex flex-1 overflow-hidden">
          <div className="w-80 border-r border-border p-4">
            <Skeleton className="h-9 w-full mb-4" />
            {[...Array(3)].map((_, i) => (
              <Skeleton key={i} className="h-16 w-full mb-2" />
            ))}
          </div>
          <div className="flex-1 p-6">
            <Skeleton className="h-64 w-full" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      {/* Top Bar */}
      <div className="border-b border-border p-4 flex items-center justify-between flex-wrap gap-4">
        <h1 className="text-2xl font-semibold" data-testid="title-numbers">Numéros</h1>
        <div className="flex gap-2">
          <Button
            onClick={() => setShowSipTrunkDialog(true)}
            variant="outline"
            data-testid="button-sip-trunk"
          >
            <Plus className="w-4 h-4" />
            SIP trunk
          </Button>
          <Button
            onClick={handleOpenRentDialog}
            variant="default"
            data-testid="button-buy-number"
          >
            <ShoppingCart className="w-4 h-4" />
            Acheter un numéro
          </Button>
        </div>
      </div>

      {/* Main Content: 2 Columns */}
      <div className="flex flex-1 overflow-hidden">
        {/* Left Column: Number List */}
        <div className="w-80 border-r border-border overflow-y-auto">
          {numbersLoading ? (
            <div className="p-4 space-y-2">
              {[...Array(4)].map((_, i) => (
                <Skeleton key={i} className="h-16 w-full" />
              ))}
            </div>
          ) : numbers && numbers.length > 0 ? (
            <div className="p-2">
              {numbers.map((number) => (
                <button
                  key={number.id}
                  onClick={() => setSelectedNumber(number)}
                  className={`w-full text-left p-3 rounded-lg mb-1 transition-colors hover-elevate ${
                    selectedNumber?.id === number.id
                      ? "bg-accent"
                      : "bg-transparent"
                  }`}
                  data-testid={`number-item-${number.id}`}
                >
                  <div className="flex items-center gap-2 mb-1">
                    <Phone className="w-4 h-4 text-muted-foreground" />
                    <span className="font-mono text-sm font-medium truncate">{number.phoneNumber}</span>
                  </div>
                  <div className="flex items-center gap-1 flex-wrap">
                    <Badge variant={number.agentId ? "default" : "secondary"} className="text-xs">
                      {number.agentId ? "Assigné" : "Non assigné"}
                    </Badge>
                    {number.forwardToNumber && (
                      <Badge variant="outline" className="text-xs">
                        <PhoneForwarded className="w-3 h-3" />
                      </Badge>
                    )}
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <div className="p-6 text-center">
              <div className="flex items-center justify-center w-16 h-16 rounded-full bg-muted mx-auto mb-4">
                <Phone className="w-8 h-8 text-muted-foreground" />
              </div>
              <h3 className="text-sm font-semibold mb-2">Aucun numéro</h3>
              <p className="text-xs text-muted-foreground mb-4">
                Achetez votre premier numéro pour commencer
              </p>
              <Button
                onClick={handleOpenRentDialog}
                size="sm"
                data-testid="button-buy-first-number"
              >
                <ShoppingCart className="w-3 h-3" />
                Acheter un numéro
              </Button>
            </div>
          )}
        </div>

        {/* Right Column: Number Details */}
        <div className="flex-1 overflow-y-auto">
          {selectedNumber ? (
            <div className="p-6 max-w-3xl mx-auto">
              <div className="mb-6">
                <div className="flex items-center justify-between mb-2">
                  <h2 className="text-2xl font-mono font-semibold" data-testid="selected-number-title">
                    {selectedNumber.phoneNumber}
                  </h2>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleCopyNumber(selectedNumber.phoneNumber)}
                    data-testid="button-copy-number"
                  >
                    <Copy className="w-4 h-4" />
                  </Button>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  {selectedNumber.isPoolNumber && (
                    <Badge variant="outline">
                      {selectedNumber.status === "rented" ? "Loué" : "Pool"}
                    </Badge>
                  )}
                  <Badge variant={selectedNumber.agentId ? "default" : "secondary"}>
                    {selectedNumber.agentId ? "Assigné" : "Non assigné"}
                  </Badge>
                  {selectedNumber.isPoolNumber && selectedNumber.rentedUntil && (
                    <Badge variant="outline">
                      <Calendar className="w-3 h-3" />
                      Jusqu'au {new Date(selectedNumber.rentedUntil).toLocaleDateString()}
                    </Badge>
                  )}
                </div>
              </div>

              <div className="space-y-6">
                {/* Mode */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Mode d'utilisation</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <Select
                      value={selectedNumber.mode || "inbound"}
                      onValueChange={(value) => handleUpdateNumber("mode", value)}
                    >
                      <SelectTrigger data-testid="select-mode">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="inbound">Appels entrants uniquement</SelectItem>
                        <SelectItem value="outbound">Appels sortants uniquement</SelectItem>
                        <SelectItem value="both">Appels entrants et sortants</SelectItem>
                      </SelectContent>
                    </Select>
                  </CardContent>
                </Card>

                {/* Agent Assignment */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Agent assigné</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <Select
                      value={selectedNumber.agentId || "none"}
                      onValueChange={(value) =>
                        handleUpdateNumber("agentId", value === "none" ? null : value)
                      }
                    >
                      <SelectTrigger data-testid="select-agent">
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
                  </CardContent>
                </Card>

                {/* Call Forwarding */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2">
                      <PhoneForwarded className="w-4 h-4" />
                      Redirection d'appel
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <Label className="text-sm font-medium">Activer la redirection</Label>
                        <p className="text-xs text-muted-foreground mt-1">
                          Redirigez automatiquement les appels vers un autre numéro
                        </p>
                      </div>
                      <Switch
                        checked={forwardEnabled}
                        onCheckedChange={handleToggleForward}
                        data-testid="switch-forward-enabled"
                      />
                    </div>

                    {forwardEnabled && (
                      <div className="space-y-3 pt-2 border-t">
                        <div className="space-y-2">
                          <Label htmlFor="forward-number" className="text-sm">
                            Numéro de destination
                          </Label>
                          <Input
                            id="forward-number"
                            type="tel"
                            placeholder="+33 6 12 34 56 78"
                            value={forwardNumber}
                            onChange={(e) => setForwardNumber(e.target.value)}
                            onBlur={handleForwardNumberBlur}
                            data-testid="input-forward-number"
                          />
                          <p className="text-xs text-muted-foreground">
                            L'agent peut transférer l'appel vers ce numéro en temps réel. Les modifications sont enregistrées automatiquement.
                          </p>
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Release Button */}
                {selectedNumber.isPoolNumber && 
                 selectedNumber.status === "rented" && 
                 organization && 
                 selectedNumber.organizationId === organization.id && (
                  <Card className="border-destructive/20">
                    <CardHeader>
                      <CardTitle className="text-base text-destructive">Zone de danger</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <Button
                        variant="destructive"
                        onClick={() => releaseNumberMutation.mutate(selectedNumber.id)}
                        disabled={releaseNumberMutation.isPending}
                        data-testid="button-release-number"
                      >
                        <Unlock className="w-4 h-4" />
                        Libérer le numéro
                      </Button>
                      <p className="text-xs text-muted-foreground mt-2">
                        Le numéro sera retourné au pool et ne sera plus associé à votre compte
                      </p>
                    </CardContent>
                  </Card>
                )}
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-center h-full p-6">
              <div className="text-center max-w-md">
                <div className="flex items-center justify-center w-20 h-20 rounded-full bg-muted mx-auto mb-6">
                  <Phone className="w-10 h-10 text-muted-foreground" />
                </div>
                <h3 className="text-xl font-semibold mb-2">
                  {numbers && numbers.length > 0
                    ? "Sélectionnez un numéro"
                    : "Aucun numéro configuré"}
                </h3>
                <p className="text-muted-foreground mb-6">
                  {numbers && numbers.length > 0
                    ? "Sélectionnez un numéro dans la liste pour voir ses détails"
                    : "Achetez votre premier numéro pour commencer à recevoir et passer des appels"}
                </p>
                {(!numbers || numbers.length === 0) && (
                  <Button onClick={handleOpenRentDialog} data-testid="button-buy-number-empty">
                    <ShoppingCart className="w-4 h-4" />
                    Acheter un numéro
                  </Button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Rent Number Dialog */}
      <Dialog open={showRentDialog} onOpenChange={setShowRentDialog}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto" data-testid="dialog-rent-number">
          <DialogHeader>
            <DialogTitle>Acheter un numéro de téléphone</DialogTitle>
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
                  <SelectTrigger id="agent" data-testid="select-agent-rent">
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
                {rentNumberMutation.isPending ? "Achat en cours..." : "Confirmer l'achat"}
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* SIP Trunk Dialog */}
      <Dialog open={showSipTrunkDialog} onOpenChange={setShowSipTrunkDialog}>
        <DialogContent className="max-w-2xl" data-testid="dialog-sip-trunk">
          <DialogHeader>
            <DialogTitle>Connecter un SIP trunk</DialogTitle>
            <DialogDescription>
              Connectez votre numéro via SIP trunking. Faites des appels entrants et sortants.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6 py-4">
            <div className="rounded-lg bg-muted/50 p-3 text-sm">
              <p className="font-mono text-xs break-all">
                sip:sip.callrounded.com;transport=tcp
              </p>
              <Button
                variant="ghost"
                size="sm"
                className="mt-2"
                onClick={() => {
                  navigator.clipboard.writeText("sip:sip.callrounded.com;transport=tcp");
                  toast({ title: "Copié", description: "URI SIP copié" });
                }}
              >
                <Copy className="w-3 h-3" />
                Copier l'URI
              </Button>
            </div>

            <div className="grid grid-cols-2 gap-6">
              <div className="space-y-4">
                <h3 className="font-semibold text-sm">Paramètres du numéro</h3>
                <div className="space-y-2">
                  <Label htmlFor="sip-phone">Numéro de téléphone</Label>
                  <Input
                    id="sip-phone"
                    type="tel"
                    placeholder="+33158273645"
                    value={sipPhoneNumber}
                    onChange={(e) => setSipPhoneNumber(e.target.value)}
                    data-testid="input-sip-phone"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="sip-friendly">Nom convivial</Label>
                  <Input
                    id="sip-friendly"
                    placeholder="Mon numéro de téléphone"
                    value={sipFriendlyName}
                    onChange={(e) => setSipFriendlyName(e.target.value)}
                    data-testid="input-sip-friendly"
                  />
                </div>
              </div>

              <div className="space-y-4">
                <h3 className="font-semibold text-sm">Paramètres SIP trunk</h3>
                <div className="space-y-2">
                  <Label htmlFor="sip-uri">URI de terminaison</Label>
                  <Input
                    id="sip-uri"
                    placeholder="sip.myprovider.com"
                    value={sipTerminationUri}
                    onChange={(e) => setSipTerminationUri(e.target.value)}
                    data-testid="input-sip-uri"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="sip-username">Nom d'utilisateur</Label>
                  <Input
                    id="sip-username"
                    placeholder="sipuser123"
                    value={sipUsername}
                    onChange={(e) => setSipUsername(e.target.value)}
                    data-testid="input-sip-username"
                  />
                  <p className="text-xs text-muted-foreground">Nom d'utilisateur SIP trunk optionnel.</p>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="sip-password">Mot de passe</Label>
                  <Input
                    id="sip-password"
                    type="password"
                    placeholder="••••••••••••"
                    value={sipPassword}
                    onChange={(e) => setSipPassword(e.target.value)}
                    data-testid="input-sip-password"
                  />
                  <p className="text-xs text-muted-foreground">Mot de passe SIP trunk optionnel.</p>
                </div>
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowSipTrunkDialog(false)}
              data-testid="button-cancel-sip"
            >
              Annuler
            </Button>
            <Button
              onClick={handleCreateSipTrunk}
              disabled={!sipPhoneNumber || !sipFriendlyName || !sipTerminationUri}
              data-testid="button-validate-sip"
            >
              Valider
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
