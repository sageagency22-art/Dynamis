import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { UserPlus, Phone, Clock, DollarSign, Save, Eye, EyeOff } from "lucide-react";
import type { Organization, Call } from "@shared/schema";

export default function Account() {
  const { toast } = useToast();
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();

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

  const { data: calls } = useQuery<Call[]>({
    queryKey: ["/api/calls"],
  });

  if (authLoading || !isAuthenticated || !user) {
    return null;
  }

  const totalCalls = calls?.length ?? 0;
  const totalMinutes = calls?.reduce((sum, call) => sum + (call.duration ?? 0) / 60, 0) ?? 0;
  const totalCost = calls?.reduce((sum, call) => sum + (call.cost ?? 0), 0) ?? 0;

  return (
    <div className="p-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-semibold mb-8">Compte</h1>

        <div className="space-y-6">
          {/* User Info */}
          <Card>
            <CardHeader>
              <CardTitle>Profil utilisateur</CardTitle>
              <CardDescription>Vos informations personnelles</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center gap-4">
                <Avatar className="w-16 h-16">
                  <AvatarImage src={user.profileImageUrl || undefined} />
                  <AvatarFallback>
                    {user.firstName?.[0]?.toUpperCase() || user.email?.[0]?.toUpperCase() || "U"}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <p className="font-semibold" data-testid="user-name">
                    {user.firstName && user.lastName
                      ? `${user.firstName} ${user.lastName}`
                      : user.email}
                  </p>
                  <p className="text-sm text-muted-foreground" data-testid="user-email">{user.email}</p>
                </div>
              </div>

              <Separator />

              <div className="grid gap-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Prénom</Label>
                    <Input defaultValue={user.firstName || ""} disabled />
                  </div>
                  <div className="space-y-2">
                    <Label>Nom</Label>
                    <Input defaultValue={user.lastName || ""} disabled />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Email</Label>
                  <Input defaultValue={user.email || ""} disabled />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Organization Info */}
          <Card>
            <CardHeader>
              <CardTitle>Organisation</CardTitle>
              <CardDescription>Informations de votre entreprise</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {orgLoading ? (
                <Skeleton className="h-10 w-full" />
              ) : (
                <>
                  <div className="space-y-2">
                    <Label>Nom de l'organisation</Label>
                    <Input defaultValue={organization?.name || ""} data-testid="org-name" />
                  </div>
                  <div className="space-y-2">
                    <Label>ID de l'organisation</Label>
                    <Input
                      defaultValue={organization?.id || ""}
                      className="font-mono text-xs"
                      disabled
                      data-testid="org-id"
                    />
                  </div>
                </>
              )}
            </CardContent>
          </Card>

          {/* Team Management */}
          <Card>
            <CardHeader>
              <CardTitle>Équipe</CardTitle>
              <CardDescription>Invitez des membres à rejoindre votre organisation</CardDescription>
            </CardHeader>
            <CardContent>
              <Button variant="outline" data-testid="button-invite-member">
                <UserPlus className="w-4 h-4" />
                Inviter un membre
              </Button>
            </CardContent>
          </Card>

          {/* API Keys */}
          <Card>
            <CardHeader>
              <CardTitle>Clés API</CardTitle>
              <CardDescription>
                Ajoutez vos propres clés API pour les services externes
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="space-y-2">
                <Label htmlFor="openai-key">OpenAI API Key</Label>
                <Input
                  id="openai-key"
                  type="password"
                  placeholder="sk-..."
                  data-testid="input-openai-key"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="elevenlabs-key">ElevenLabs API Key</Label>
                <Input
                  id="elevenlabs-key"
                  type="password"
                  placeholder="..."
                  data-testid="input-elevenlabs-key"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="twilio-sid">Twilio Account SID</Label>
                <Input
                  id="twilio-sid"
                  type="password"
                  placeholder="AC..."
                  data-testid="input-twilio-sid"
                />
              </div>
            </CardContent>
          </Card>

          {/* Global Stats */}
          <Card>
            <CardHeader>
              <CardTitle>Historique global</CardTitle>
              <CardDescription>Statistiques cumulées de votre compte</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="flex items-center gap-3">
                  <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-primary/10">
                    <Phone className="w-5 h-5 text-primary" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold" data-testid="total-calls">{totalCalls}</p>
                    <p className="text-xs text-muted-foreground">Appels total</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-primary/10">
                    <Clock className="w-5 h-5 text-primary" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold" data-testid="total-minutes">
                      {Math.round(totalMinutes)}
                    </p>
                    <p className="text-xs text-muted-foreground">Minutes total</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-primary/10">
                    <DollarSign className="w-5 h-5 text-primary" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold font-mono" data-testid="total-cost">
                      {totalCost.toFixed(2)} €
                    </p>
                    <p className="text-xs text-muted-foreground">Coût total</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
