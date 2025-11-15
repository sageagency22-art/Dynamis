import { useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Check } from "lucide-react";
import {
  SiGoogle,
  SiNotion,
  SiStripe,
  SiSlack,
  SiTrello,
  SiAsana,
  SiHubspot,
  SiSalesforce,
  SiZapier,
  SiAirtable,
  SiCalendly,
  SiGooglecalendar,
} from "react-icons/si";
import type { Integration } from "@shared/schema";

const AVAILABLE_INTEGRATIONS = [
  { id: "google-calendar", name: "Google Calendar", icon: SiGooglecalendar, description: "Gérer les rendez-vous et événements" },
  { id: "notion", name: "Notion", icon: SiNotion, description: "Synchroniser avec vos bases de données Notion" },
  { id: "stripe", name: "Stripe", icon: SiStripe, description: "Traiter les paiements" },
  { id: "slack", name: "Slack", icon: SiSlack, description: "Notifications et messages" },
  { id: "hubspot", name: "HubSpot", icon: SiHubspot, description: "CRM et marketing automation" },
  { id: "salesforce", name: "Salesforce", icon: SiSalesforce, description: "Gestion de la relation client" },
  { id: "calendly", name: "Calendly", icon: SiCalendly, description: "Planification de rendez-vous" },
  { id: "trello", name: "Trello", icon: SiTrello, description: "Gestion de projets et tâches" },
  { id: "asana", name: "Asana", icon: SiAsana, description: "Collaboration et gestion de projet" },
  { id: "airtable", name: "Airtable", icon: SiAirtable, description: "Base de données collaborative" },
  { id: "zapier", name: "Zapier", icon: SiZapier, description: "Automatisation de workflows" },
  { id: "google-sheets", name: "Google Sheets", icon: SiGoogle, description: "Feuilles de calcul collaboratives" },
];

export default function Integrations() {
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

  const { data: connectedIntegrations, isLoading } = useQuery<Integration[]>({
    queryKey: ["/api/integrations"],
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

  const isConnected = (integrationId: string) => {
    return connectedIntegrations?.some((int) => int.type === integrationId && int.connected);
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
            {AVAILABLE_INTEGRATIONS.map((integration) => {
              const connected = isConnected(integration.id);
              const Icon = integration.icon;
              
              return (
                <Card
                  key={integration.id}
                  className="hover-elevate transition-all"
                  data-testid={`integration-${integration.id}`}
                >
                  <CardHeader className="space-y-3">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center justify-center w-12 h-12 rounded-lg bg-muted">
                        <Icon className="w-6 h-6" />
                      </div>
                      {connected && (
                        <Badge variant="default" className="gap-1">
                          <Check className="w-3 h-3" />
                          Connecté
                        </Badge>
                      )}
                    </div>
                    <div>
                      <CardTitle className="text-base">{integration.name}</CardTitle>
                      <CardDescription className="text-xs mt-1">
                        {integration.description}
                      </CardDescription>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <Button
                      variant={connected ? "outline" : "default"}
                      size="sm"
                      className="w-full"
                      data-testid={`button-${integration.id}`}
                    >
                      {connected ? "Gérer" : "Connecter"}
                    </Button>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
