import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { isUnauthorizedError } from "@/lib/authUtils";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Database, Plus, Trash2 } from "lucide-react";
import type { DataCenter, DataCenterItem } from "@shared/schema";

export default function DataCenterPage() {
  const { toast } = useToast();
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const [selectedDataCenter, setSelectedDataCenter] = useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [newDbName, setNewDbName] = useState("");
  const [newDbDescription, setNewDbDescription] = useState("");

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

  const { data: dataCenters, isLoading } = useQuery<DataCenter[]>({
    queryKey: ["/api/data-centers"],
  });

  const { data: items } = useQuery<DataCenterItem[]>({
    queryKey: ["/api/data-centers", selectedDataCenter, "items"],
    enabled: !!selectedDataCenter,
  });

  const createDataCenterMutation = useMutation({
    mutationFn: async (data: { name: string; description: string }): Promise<DataCenter> => {
      return await apiRequest("POST", "/api/data-centers", {
        ...data,
        columns: [
          { id: "col1", name: "Nom", type: "text" },
          { id: "col2", name: "Valeur", type: "text" },
        ],
      });
    },
    onSuccess: (data: DataCenter) => {
      queryClient.invalidateQueries({ queryKey: ["/api/data-centers"] });
      toast({
        title: "Base créée",
        description: `La base "${data.name}" a été créée.`,
      });
      setDialogOpen(false);
      setNewDbName("");
      setNewDbDescription("");
      setSelectedDataCenter(data.id);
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
        description: "Impossible de créer la base.",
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
              <Skeleton className="h-9 w-56 mb-2" />
              <Skeleton className="h-4 w-96" />
            </div>
            <Skeleton className="h-9 w-36" />
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <Card className="lg:col-span-1">
              <CardHeader>
                <Skeleton className="h-6 w-32" />
              </CardHeader>
              <CardContent className="space-y-2">
                {[...Array(4)].map((_, i) => (
                  <Skeleton key={i} className="h-12 w-full" />
                ))}
              </CardContent>
            </Card>
            <Card className="lg:col-span-2">
              <CardHeader>
                <Skeleton className="h-6 w-48" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-64 w-full" />
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    );
  }

  const activeDataCenter = dataCenters?.find((dc) => dc.id === selectedDataCenter);

  return (
    <div className="p-8">
      <div className="max-w-7xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-semibold">Centre de données</h1>
            <p className="text-sm text-muted-foreground mt-1">
              Créez des bases de données personnalisées pour vos agents
            </p>
          </div>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button data-testid="button-create-database">
                <Plus className="w-4 h-4" />
                Créer une base
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Créer une nouvelle base</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label htmlFor="db-name">Nom de la base</Label>
                  <Input
                    id="db-name"
                    placeholder="Ex: Tarifs, Services, Contacts VIP..."
                    value={newDbName}
                    onChange={(e) => setNewDbName(e.target.value)}
                    data-testid="input-database-name"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="db-description">Description</Label>
                  <Input
                    id="db-description"
                    placeholder="Description de la base..."
                    value={newDbDescription}
                    onChange={(e) => setNewDbDescription(e.target.value)}
                  />
                </div>
                <Button
                  className="w-full"
                  onClick={() => createDataCenterMutation.mutate({ name: newDbName, description: newDbDescription })}
                  disabled={!newDbName.trim() || createDataCenterMutation.isPending}
                  data-testid="button-submit-database"
                >
                  {createDataCenterMutation.isPending ? "Création..." : "Créer la base"}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        <div className="flex gap-6">
          {/* Sidebar with database list */}
          <div className="w-64 flex-shrink-0">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Bases de données</CardTitle>
              </CardHeader>
              <CardContent className="p-2">
                {isLoading ? (
                  <div className="space-y-2">
                    {[...Array(3)].map((_, i) => (
                      <Skeleton key={i} className="h-10 w-full" />
                    ))}
                  </div>
                ) : dataCenters && dataCenters.length > 0 ? (
                  <div className="space-y-1">
                    {dataCenters.map((dc) => (
                      <button
                        key={dc.id}
                        className={`w-full text-left px-3 py-2 rounded-md text-sm transition-colors hover-elevate ${
                          selectedDataCenter === dc.id
                            ? "bg-primary text-primary-foreground"
                            : "hover:bg-muted"
                        }`}
                        onClick={() => setSelectedDataCenter(dc.id)}
                        data-testid={`database-${dc.id}`}
                      >
                        {dc.name}
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground text-center py-4">
                    Aucune base
                  </p>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Main content area */}
          <div className="flex-1">
            {activeDataCenter ? (
              <Card>
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div>
                      <CardTitle>{activeDataCenter.name}</CardTitle>
                      {activeDataCenter.description && (
                        <CardDescription className="mt-1">
                          {activeDataCenter.description}
                        </CardDescription>
                      )}
                    </div>
                    <Button variant="outline" size="sm">
                      <Plus className="w-3 h-3" />
                      Ajouter une ligne
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="border rounded-lg overflow-hidden">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          {activeDataCenter.columns?.map((col: any) => (
                            <TableHead key={col.id}>{col.name}</TableHead>
                          ))}
                          <TableHead className="w-12"></TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {items && items.length > 0 ? (
                          items.map((item) => (
                            <TableRow key={item.id}>
                              {activeDataCenter.columns?.map((col: any) => (
                                <TableCell key={col.id}>
                                  {item.data[col.id] || "-"}
                                </TableCell>
                              ))}
                              <TableCell>
                                <Button variant="ghost" size="icon" className="h-8 w-8">
                                  <Trash2 className="w-3 h-3" />
                                </Button>
                              </TableCell>
                            </TableRow>
                          ))
                        ) : (
                          <TableRow>
                            <TableCell
                              colSpan={activeDataCenter.columns?.length + 1}
                              className="text-center text-muted-foreground py-8"
                            >
                              Aucune donnée
                            </TableCell>
                          </TableRow>
                        )}
                      </TableBody>
                    </Table>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <div className="text-center py-20">
                <div className="flex items-center justify-center w-20 h-20 rounded-full bg-muted mx-auto mb-6">
                  <Database className="w-10 h-10 text-muted-foreground" />
                </div>
                <h3 className="text-xl font-semibold mb-2">Sélectionnez ou créez une base</h3>
                <p className="text-muted-foreground max-w-md mx-auto">
                  Les bases de données vous permettent de stocker des informations que vos agents
                  peuvent consulter durant les appels.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
