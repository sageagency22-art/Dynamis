import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Loader2, Check, X } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";

export default function IntegrationsCallback() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [status, setStatus] = useState<"loading" | "success" | "error">("loading");
  const [message, setMessage] = useState<string>("");

  useEffect(() => {
    const handleCallback = async () => {
      try {
        // Parse URL parameters
        const params = new URLSearchParams(window.location.search);
        const code = params.get("code");
        const state = params.get("state");
        const error = params.get("error");
        const errorDescription = params.get("error_description");

        // Check for OAuth errors
        if (error) {
          throw new Error(errorDescription || error);
        }

        if (!code || !state) {
          throw new Error("Missing OAuth parameters");
        }

        // Decode state to get provider ID
        const stateData = atob(state);
        const [organizationId, providerId] = stateData.split(":");

        if (!providerId) {
          throw new Error("Invalid state parameter");
        }

        // Exchange code for tokens
        const response = await apiRequest("POST", "/api/integrations/callback", {
          providerId,
          code,
          state,
        });
        
        if (!response.ok) {
          const error = await response.json();
          throw new Error(error.message || "Failed to complete OAuth");
        }

        setStatus("success");
        setMessage("Intégration connectée avec succès !");

        toast({
          title: "Connexion réussie",
          description: "Votre intégration a été configurée avec succès",
        });

        // Redirect to integrations page after 2 seconds
        setTimeout(() => {
          setLocation("/integrations");
        }, 2000);
      } catch (error: any) {
        console.error("OAuth callback error:", error);
        setStatus("error");
        setMessage(error.message || "Erreur lors de la connexion");

        toast({
          title: "Erreur de connexion",
          description: error.message || "Impossible de connecter l'intégration",
          variant: "destructive",
        });
      }
    };

    handleCallback();
  }, [toast, setLocation]);

  return (
    <div className="p-8 flex items-center justify-center min-h-screen">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            {status === "loading" && <Loader2 className="w-5 h-5 animate-spin" />}
            {status === "success" && <Check className="w-5 h-5 text-green-500" />}
            {status === "error" && <X className="w-5 h-5 text-red-500" />}
            {status === "loading" && "Connexion en cours..."}
            {status === "success" && "Connexion réussie"}
            {status === "error" && "Erreur de connexion"}
          </CardTitle>
          <CardDescription>
            {status === "loading" && "Veuillez patienter pendant que nous configurons votre intégration"}
            {status === "success" && message}
            {status === "error" && message}
          </CardDescription>
        </CardHeader>
        {status === "error" && (
          <CardContent>
            <Button
              variant="outline"
              className="w-full"
              onClick={() => setLocation("/integrations")}
              data-testid="button-return"
            >
              Retour aux intégrations
            </Button>
          </CardContent>
        )}
      </Card>
    </div>
  );
}
