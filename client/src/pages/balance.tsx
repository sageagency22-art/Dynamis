import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { isUnauthorizedError } from "@/lib/authUtils";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Wallet, Download, CreditCard } from "lucide-react";
import type { Organization, Payment } from "@shared/schema";

const RECHARGE_AMOUNTS = [10, 25, 50, 100, 250, 500];

export default function Balance() {
  const { toast } = useToast();
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const [activeTab, setActiveTab] = useState("recharge");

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

  const { data: organization, isLoading: orgLoading } = useQuery<Organization>({
    queryKey: ["/api/organization"],
  });

  const { data: payments, isLoading: paymentsLoading } = useQuery<Payment[]>({
    queryKey: ["/api/payments"],
  });

  const rechargeMutation = useMutation({
    mutationFn: async (amount: number) => {
      const response = await fetch("/api/payments/recharge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount }),
        credentials: "include",
      });

      if (!response.ok) {
        let errorMessage = "Failed to create checkout session";
        
        // Try to parse JSON error, fallback to text if not JSON
        const contentType = response.headers.get("content-type");
        if (contentType && contentType.includes("application/json")) {
          try {
            const error = await response.json();
            errorMessage = error.message || errorMessage;
          } catch (e) {
            errorMessage = `Server error (${response.status})`;
          }
        } else {
          const text = await response.text();
          errorMessage = `Server error: ${text.substring(0, 100)}`;
        }
        
        throw new Error(errorMessage);
      }

      return response.json();
    },
    onSuccess: (data: any) => {
      // Redirect to Stripe Checkout
      if (data.checkoutUrl) {
        window.location.href = data.checkoutUrl;
      } else {
        toast({
          title: "Erreur",
          description: "URL de paiement non reçue",
          variant: "destructive",
        });
      }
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
        title: "Erreur de paiement",
        description: error.message || "Impossible de créer la session de paiement.",
        variant: "destructive",
      });
    },
  });

  if (authLoading || !isAuthenticated) {
    return null;
  }

  return (
    <div className="p-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-semibold mb-8">Balance</h1>

        {/* Current Balance */}
        <Card className="mb-8 bg-gradient-to-br from-primary/5 to-primary/10 border-primary/20">
          <CardHeader>
            <CardDescription className="text-foreground/70">Solde actuel</CardDescription>
            <CardTitle className="text-4xl font-bold font-mono" data-testid="current-balance">
              {orgLoading ? (
                <Skeleton className="h-12 w-32" />
              ) : (
                `${organization?.balance?.toFixed(2) ?? "0.00"} €`
              )}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Wallet className="w-4 h-4" />
              <span>Crédits disponibles pour vos appels</span>
            </div>
          </CardContent>
        </Card>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="recharge" data-testid="tab-recharge">Recharger</TabsTrigger>
            <TabsTrigger value="subscription" data-testid="tab-subscription">Abonnement</TabsTrigger>
            <TabsTrigger value="history" data-testid="tab-history">Historique</TabsTrigger>
          </TabsList>

          <TabsContent value="recharge" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle>Recharger mon solde</CardTitle>
                <CardDescription>
                  Ajoutez des crédits à votre compte pour utiliser vos agents vocaux
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  {RECHARGE_AMOUNTS.map((amount) => (
                    <Button
                      key={amount}
                      variant="outline"
                      className="h-auto py-6 flex flex-col gap-2 hover-elevate"
                      onClick={() => rechargeMutation.mutate(amount)}
                      disabled={rechargeMutation.isPending}
                      data-testid={`button-recharge-${amount}`}
                    >
                      <CreditCard className="w-5 h-5 text-muted-foreground" />
                      <span className="text-2xl font-bold font-mono">{amount} €</span>
                    </Button>
                  ))}
                </div>
                <p className="text-xs text-muted-foreground mt-4">
                  Paiement sécurisé via Stripe. Vos crédits sont ajoutés immédiatement.
                </p>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="subscription" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle>Abonnements</CardTitle>
                <CardDescription>Économisez avec nos forfaits mensuels ou annuels</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid md:grid-cols-2 gap-6">
                  <Card className="border-2">
                    <CardHeader>
                      <div className="flex items-center justify-between">
                        <CardTitle>Mensuel</CardTitle>
                        <Badge variant="outline">Flexible</Badge>
                      </div>
                      <div className="text-3xl font-bold font-mono">99 € <span className="text-base font-normal text-muted-foreground">/mois</span></div>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <ul className="space-y-2 text-sm">
                        <li className="flex items-center gap-2">
                          <div className="w-1.5 h-1.5 rounded-full bg-primary" />
                          100 € de crédits inclus
                        </li>
                        <li className="flex items-center gap-2">
                          <div className="w-1.5 h-1.5 rounded-full bg-primary" />
                          -10% sur les recharges
                        </li>
                        <li className="flex items-center gap-2">
                          <div className="w-1.5 h-1.5 rounded-full bg-primary" />
                          Support prioritaire
                        </li>
                      </ul>
                      <Button variant="outline" className="w-full">S'abonner</Button>
                    </CardContent>
                  </Card>

                  <Card className="border-2 border-primary">
                    <CardHeader>
                      <div className="flex items-center justify-between">
                        <CardTitle>Annuel</CardTitle>
                        <Badge>-20%</Badge>
                      </div>
                      <div className="text-3xl font-bold font-mono">949 € <span className="text-base font-normal text-muted-foreground">/an</span></div>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <ul className="space-y-2 text-sm">
                        <li className="flex items-center gap-2">
                          <div className="w-1.5 h-1.5 rounded-full bg-primary" />
                          1 200 € de crédits inclus
                        </li>
                        <li className="flex items-center gap-2">
                          <div className="w-1.5 h-1.5 rounded-full bg-primary" />
                          -20% sur les recharges
                        </li>
                        <li className="flex items-center gap-2">
                          <div className="w-1.5 h-1.5 rounded-full bg-primary" />
                          Support prioritaire 24/7
                        </li>
                        <li className="flex items-center gap-2">
                          <div className="w-1.5 h-1.5 rounded-full bg-primary" />
                          Accès aux fonctionnalités bêta
                        </li>
                      </ul>
                      <Button className="w-full">S'abonner</Button>
                    </CardContent>
                  </Card>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="history" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle>Historique des paiements</CardTitle>
                <CardDescription>Vos transactions et factures</CardDescription>
              </CardHeader>
              <CardContent>
                {paymentsLoading ? (
                  <div className="space-y-3">
                    {[...Array(5)].map((_, i) => (
                      <Skeleton key={i} className="h-16 w-full" />
                    ))}
                  </div>
                ) : payments && payments.length > 0 ? (
                  <div className="space-y-2">
                    {payments.map((payment) => (
                      <div
                        key={payment.id}
                        className="flex items-center justify-between p-4 rounded-lg border border-border hover-elevate"
                        data-testid={`payment-${payment.id}`}
                      >
                        <div className="flex-1">
                          <div className="flex items-center gap-3">
                            <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-muted">
                              <CreditCard className="w-5 h-5 text-muted-foreground" />
                            </div>
                            <div>
                              <p className="font-medium">{payment.description || "Recharge"}</p>
                              <p className="text-sm text-muted-foreground">
                                {new Date(payment.createdAt!).toLocaleDateString("fr-FR")}
                              </p>
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-4">
                          <span className="text-lg font-bold font-mono">
                            +{payment.amount.toFixed(2)} €
                          </span>
                          <Button variant="ghost" size="icon">
                            <Download className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-12">
                    <Wallet className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                    <p className="text-sm text-muted-foreground">Aucune transaction pour le moment</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
