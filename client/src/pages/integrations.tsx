import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Check, ExternalLink, AlertCircle } from "lucide-react";
import {
  SiGoogle,
  SiNotion,
  SiSlack,
  SiTrello,
  SiAsana,
  SiHubspot,
  SiSalesforce,
  SiAirtable,
  SiCalendly,
  SiGooglecalendar,
} from "react-icons/si";
import type { Integration } from "@shared/schema";
import { apiRequest, queryClient } from "@/lib/queryClient";

interface IntegrationProvider {
  id: string;
  name: string;
  displayName: string;
  provider: string;
  category: string;
  description: string;
  iconUrl?: string;
  connectorType: "replit" | "manual";
  connectorId?: string;
  oauthConfig?: {
    authorizationUrl: string;
    tokenUrl: string;
    scopes: string[];
  };
  capabilities: string[];
  enabled: boolean;
}

const INTEGRATION_ICONS: Record<string, any> = {
  "google-calendar": SiGooglecalendar,
  "google-sheets": SiGoogle,
  "notion": SiNotion,
  "slack": SiSlack,
  "hubspot": SiHubspot,
  "salesforce": SiSalesforce,
  "trello": SiTrello,
  "asana": SiAsana,
  "airtable": SiAirtable,
  "calendly": SiCalendly,
};

export default function Integrations() {
  const { toast } = useToast();
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const [connectingProvider, setConnectingProvider] = useState<string | null>(null);
  const [selectedProvider, setSelectedProvider] = useState<IntegrationProvider | null>(null);
  const [showConnectDialog, setShowConnectDialog] = useState(false);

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

  const { data: catalog, isLoading: catalogLoading } = useQuery<IntegrationProvider[]>({
    queryKey: ["/api/integrations/catalog"],
    enabled: isAuthenticated,
  });

  const { data: connectedIntegrations, isLoading: integrationsLoading } = useQuery<Integration[]>({
    queryKey: ["/api/integrations"],
    enabled: isAuthenticated,
  });

  const connectMutation = useMutation({
    mutationFn: async (providerId: string) => {
      const redirectUri = `${window.location.origin}/integrations/callback`;
      const response = await apiRequest("POST", "/api/integrations/connect", { providerId, redirectUri });
      if (!response.ok) {
        throw new Error("Failed to initiate connection");
      }
      return await response.json() as 
        | { type: "oauth"; authUrl?: string; state?: string }
        | { type: "replit"; message: string; connectorId: string };
    },
    onSuccess: (data, providerId) => {
      if (data.type === "replit") {
        toast({
          title: "Intégration Replit",
          description: "Cette intégration utilise Replit Connector. Veuillez la configurer via l'interface Replit.",
        });
        setConnectingProvider(null);
        return;
      }

      if (data.authUrl) {
        window.location.href = data.authUrl;
      } else {
        toast({
          title: "Erreur",
          description: "URL d'autorisation manquante",
          variant: "destructive",
        });
        setConnectingProvider(null);
      }
    },
    onError: (error: any) => {
      toast({
        title: "Erreur de connexion",
        description: error.message || "Impossible d'initier la connexion",
        variant: "destructive",
      });
      setConnectingProvider(null);
    },
  });

  const disconnectMutation = useMutation({
    mutationFn: async (integrationId: string) => {
      const response = await apiRequest("POST", `/api/integrations/disconnect/${integrationId}`);
      if (!response.ok) {
        throw new Error("Failed to disconnect");
      }
      return await response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/integrations"] });
      toast({
        title: "Intégration déconnectée",
        description: "L'intégration a été déconnectée avec succès",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Erreur",
        description: error.message || "Impossible de déconnecter l'intégration",
        variant: "destructive",
      });
    },
  });

  if (authLoading || !isAuthenticated) {
    return (
      <div className="p-8">
        <div className="max-w-7xl mx-auto">
          <div className="mb-8">
            <Skeleton className="h-9 w-48 mb-2" />
            <Skeleton className="h-4 w-96" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {[...Array(12)].map((_, i) => (
              <Skeleton key={i} className="h-48 w-full" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  const isLoading = catalogLoading || integrationsLoading;

  const getIntegrationStatus = (provider: IntegrationProvider) => {
    const connected = connectedIntegrations?.find(
      (int) => int.type === provider.id && int.connected
    );
    return connected;
  };

  const handleConnect = (provider: IntegrationProvider) => {
    setSelectedProvider(provider);
    
    if (!provider.enabled) {
      toast({
        title: "Intégration désactivée",
        description: "Cette intégration n'est pas encore disponible.",
        variant: "destructive",
      });
      return;
    }

    if (provider.connectorType === "manual") {
      // For manual OAuth, show dialog first
      setShowConnectDialog(true);
    } else {
      // For Replit connectors, initiate directly
      setConnectingProvider(provider.id);
      connectMutation.mutate(provider.id);
    }
  };

  const handleConfirmConnect = () => {
    if (selectedProvider) {
      setConnectingProvider(selectedProvider.id);
      setShowConnectDialog(false);
      connectMutation.mutate(selectedProvider.id);
    }
  };

  const handleDisconnect = (provider: IntegrationProvider) => {
    const connected = getIntegrationStatus(provider);
    if (connected) {
      disconnectMutation.mutate(connected.id);
    }
  };

  return (
    <div className="p-8">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-semibold mb-2">Intégrations</h1>
          <p className="text-muted-foreground">
            Connectez vos applications favorites pour enrichir vos agents vocaux
          </p>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {[...Array(12)].map((_, i) => (
              <Skeleton key={i} className="h-48 w-full" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {catalog?.map((provider) => {
              const connected = getIntegrationStatus(provider);
              const Icon = INTEGRATION_ICONS[provider.id] || SiGoogle;
              const isConnecting = connectingProvider === provider.id;
              
              return (
                <Card
                  key={provider.id}
                  className="hover-elevate transition-all"
                  data-testid={`integration-${provider.id}`}
                >
                  <CardHeader className="space-y-3">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center justify-center w-12 h-12 rounded-lg bg-muted">
                        <Icon className="w-6 h-6" />
                      </div>
                      <div className="flex flex-col gap-1">
                        {connected && (
                          <Badge variant="default" className="gap-1">
                            <Check className="w-3 h-3" />
                            Connecté
                          </Badge>
                        )}
                        {!provider.enabled && (
                          <Badge variant="secondary" className="gap-1">
                            <AlertCircle className="w-3 h-3" />
                            Bientôt
                          </Badge>
                        )}
                      </div>
                    </div>
                    <div>
                      <CardTitle className="text-base">{provider.displayName}</CardTitle>
                      <CardDescription className="text-xs mt-1">
                        {provider.description}
                      </CardDescription>
                    </div>
                  </CardHeader>
                  <CardContent>
                    {connected ? (
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          className="flex-1"
                          disabled={disconnectMutation.isPending}
                          onClick={() => handleDisconnect(provider)}
                          data-testid={`button-disconnect-${provider.id}`}
                        >
                          Déconnecter
                        </Button>
                      </div>
                    ) : (
                      <Button
                        variant="default"
                        size="sm"
                        className="w-full"
                        disabled={!provider.enabled || isConnecting}
                        onClick={() => handleConnect(provider)}
                        data-testid={`button-connect-${provider.id}`}
                      >
                        {isConnecting ? "Connexion..." : "Connecter"}
                      </Button>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {/* OAuth Connection Dialog */}
      <Dialog open={showConnectDialog} onOpenChange={setShowConnectDialog}>
        <DialogContent data-testid="dialog-connect">
          <DialogHeader>
            <DialogTitle>Connecter {selectedProvider?.displayName}</DialogTitle>
            <DialogDescription>
              Vous allez être redirigé vers {selectedProvider?.displayName} pour autoriser l'accès.
              Une fois autorisé, vous reviendrez ici automatiquement.
            </DialogDescription>
          </DialogHeader>
          <div className="flex items-center gap-2 p-4 rounded-lg bg-muted">
            <ExternalLink className="w-4 h-4 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">
              Cette action ouvrira une nouvelle page
            </p>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowConnectDialog(false)}
              data-testid="button-cancel"
            >
              Annuler
            </Button>
            <Button
              onClick={handleConfirmConnect}
              data-testid="button-confirm-connect"
            >
              Continuer
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
