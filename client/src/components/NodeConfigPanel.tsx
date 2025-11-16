import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Plus, X, Wrench, Database, Bot, BookOpen, Trash2 } from "lucide-react";
import type { AgentNode } from "@shared/schema";

interface LLMModel {
  id: string;
  name: string;
  provider: string;
  contextWindow: number;
  costPer1MTokensInput: number;
  costPer1MTokensOutput: number;
  costPerMinute?: number;
  features: string[];
  description: string;
}

interface NodeConfigPanelProps {
  agentId: string;
  nodeId: string | null;
  onClose: () => void;
}

export function NodeConfigPanel({ agentId, nodeId, onClose }: NodeConfigPanelProps) {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("llm");

  // Fetch all agent nodes (using shared query client pattern)
  const { data: nodes = [], isLoading: nodesLoading } = useQuery<AgentNode[]>({
    queryKey: ["/api/agents", agentId, "nodes"],
    enabled: !!agentId,
  });

  // Find the selected node from the list
  const node = nodes.find((n) => n.id === nodeId);
  const isLoading = nodesLoading;

  // Fetch available LLM models
  const { data: models = [], isLoading: modelsLoading } = useQuery<LLMModel[]>({
    queryKey: ["/api/models"],
  });

  // Update node mutation
  const updateNodeMutation = useMutation({
    mutationFn: async (data: Partial<AgentNode>) => {
      const res = await apiRequest("PATCH", `/api/nodes/${nodeId}`, data);
      
      // Check if request was successful
      if (!res.ok) {
        const error = await res.text();
        throw new Error(error || `Failed to update node: ${res.status}`);
      }
      
      // Only parse JSON if response has content
      const contentType = res.headers.get("content-type");
      if (contentType && contentType.includes("application/json")) {
        return await res.json();
      }
      return { success: true };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/agents", agentId, "nodes"] });
      toast({
        title: "Configuration enregistrée",
        description: "Les modifications ont été sauvegardées.",
      });
    },
    onError: () => {
      toast({
        title: "Erreur",
        description: "Impossible de sauvegarder les modifications.",
        variant: "destructive",
      });
    },
  });

  // Delete node mutation
  const deleteNodeMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("DELETE", `/api/nodes/${nodeId}`);
      if (!res.ok) {
        throw new Error(`Failed to delete node: ${res.status}`);
      }
      return true;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/agents", agentId, "nodes"] });
      onClose();
      toast({
        title: "Nœud supprimé",
        description: "Le nœud a été supprimé avec succès.",
      });
    },
    onError: () => {
      toast({
        title: "Erreur",
        description: "Impossible de supprimer le nœud.",
        variant: "destructive",
      });
    },
  });

  if (!nodeId) {
    return (
      <div className="h-full flex items-center justify-center p-8">
        <div className="text-center space-y-2">
          <Bot className="w-12 h-12 mx-auto text-muted-foreground" />
          <p className="text-sm text-muted-foreground">
            Sélectionnez un nœud pour le configurer
          </p>
        </div>
      </div>
    );
  }

  // Handle loading state
  if (isLoading) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="text-center space-y-2">
          <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm text-muted-foreground">Chargement...</p>
        </div>
      </div>
    );
  }

  // Handle missing node (deleted or invalid ID)
  if (!node) {
    return (
      <div className="h-full flex items-center justify-center p-8">
        <div className="text-center space-y-4">
          <Bot className="w-12 h-12 mx-auto text-muted-foreground" />
          <div className="space-y-2">
            <p className="text-sm font-medium">Node not found</p>
            <p className="text-xs text-muted-foreground">
              This node may have been deleted or doesn't exist.
            </p>
          </div>
          <Button variant="outline" onClick={onClose} data-testid="button-close-missing-node">
            Close panel
          </Button>
        </div>
      </div>
    );
  }

  const selectedModel = models.find((m) => m.id === node.llmModel);

  return (
    <div className="h-full flex flex-col bg-background">
      {/* Header */}
      <div className="border-b border-border p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Bot className="w-5 h-5 text-muted-foreground" />
            <Input
              defaultValue={node.label}
              onBlur={(e) => updateNodeMutation.mutate({ label: e.target.value })}
              className="border-0 p-0 h-auto text-base font-semibold focus-visible:ring-0"
              data-testid="input-node-label"
            />
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            data-testid="button-close-config"
          >
            <X className="w-4 h-4" />
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">
          Configure your agent's node here.
        </p>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col">
        <TabsList className="w-full justify-start rounded-none border-b border-border px-4 h-12 bg-background">
          <TabsTrigger 
            value="llm" 
            className="gap-2 data-[state=active]:bg-muted" 
            data-testid="tab-llm"
          >
            <Bot className="w-4 h-4" />
            LLM
          </TabsTrigger>
          <TabsTrigger 
            value="tools" 
            className="gap-2 data-[state=active]:bg-muted"
            data-testid="tab-tools"
          >
            <Wrench className="w-4 h-4" />
            Tools
          </TabsTrigger>
          <TabsTrigger 
            value="variables" 
            className="gap-2 data-[state=active]:bg-muted"
            data-testid="tab-variables"
          >
            <Database className="w-4 h-4" />
            Variables
          </TabsTrigger>
          <TabsTrigger 
            value="knowledge" 
            className="gap-2 data-[state=active]:bg-muted"
            data-testid="tab-knowledge"
          >
            <BookOpen className="w-4 h-4" />
            Knowledge
          </TabsTrigger>
        </TabsList>

        <div className="flex-1 overflow-y-auto">
          <TabsContent value="llm" className="p-4 space-y-6 m-0">
            {/* Model Selection */}
            <div className="space-y-3">
              <Label htmlFor="model-select" className="text-sm font-medium">
                Language Model Configuration
              </Label>
              <Select
                value={node.llmModel || ""}
                onValueChange={(value) => updateNodeMutation.mutate({ llmModel: value })}
                disabled={modelsLoading}
              >
                <SelectTrigger id="model-select" data-testid="select-llm-model">
                  <SelectValue placeholder={modelsLoading ? "Loading models..." : "Select a model..."} />
                </SelectTrigger>
                <SelectContent>
                  {modelsLoading ? (
                    <SelectItem value="__loading__" disabled>
                      Loading models...
                    </SelectItem>
                  ) : models.length === 0 ? (
                    <SelectItem value="__empty__" disabled>
                      No models available
                    </SelectItem>
                  ) : (
                    models.map((model) => (
                      <SelectItem key={model.id} value={model.id}>
                        <div className="flex items-center gap-2">
                          <span className="font-medium">{model.name}</span>
                          <Badge variant="outline" className="text-xs">
                            {model.provider}
                          </Badge>
                        </div>
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>

              {/* Model Info */}
              {selectedModel && (
                <Card>
                  <CardHeader className="p-4 space-y-1">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-sm">{selectedModel.name}</CardTitle>
                      <Badge variant="secondary" className="text-xs">
                        {selectedModel.costPerMinute?.toFixed(3)} €/min
                      </Badge>
                    </div>
                    <CardDescription className="text-xs">
                      {selectedModel.description}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="p-4 pt-0 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-muted-foreground">Context Window</span>
                      <span className="font-medium">
                        {selectedModel.contextWindow.toLocaleString()} tokens
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {selectedModel.features.map((feature) => (
                        <Badge key={feature} variant="outline" className="text-xs">
                          {feature}
                        </Badge>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>

            <Separator />

            {/* Node Script/Prompt */}
            <div className="space-y-3">
              <div className="space-y-1">
                <Label htmlFor="node-script" className="text-sm font-medium">
                  Node prompt
                </Label>
                <p className="text-xs text-muted-foreground">
                  Define the objective and instructions for this conversation step.
                </p>
              </div>
              <Textarea
                id="node-script"
                placeholder="Objectif&#10;&#10;Qualifier la raison de l'appel..."
                className="min-h-[200px] font-mono text-xs"
                defaultValue={node.script || ""}
                onBlur={(e) => updateNodeMutation.mutate({ script: e.target.value })}
                data-testid="textarea-node-script"
              />
              <p className="text-xs text-muted-foreground">
                Node specific instructions for the agent. Use {"{...}"} to add variables.
              </p>
            </div>
          </TabsContent>

          <TabsContent value="tools" className="p-4 space-y-6 m-0">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Tools Configuration</CardTitle>
                <CardDescription className="text-xs">
                  Configure tools that your agent can use in this state.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button variant="outline" size="sm" className="w-full" data-testid="button-add-tool">
                  <Plus className="w-3 h-3" />
                  Add Tool
                </Button>
                <p className="text-xs text-muted-foreground mt-4 text-center">
                  No tools configured yet.
                </p>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="variables" className="p-4 space-y-6 m-0">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Variables to extract during the conversation</CardTitle>
                <CardDescription className="text-xs">
                  JSON variables can not be extracted for now
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button variant="outline" size="sm" className="w-full" data-testid="button-add-variable">
                  <Plus className="w-3 h-3" />
                  Add a variable
                </Button>
                <p className="text-xs text-muted-foreground mt-4 text-center">
                  No variables selected
                </p>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="knowledge" className="p-4 space-y-6 m-0">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Knowledge Bases</CardTitle>
                <CardDescription className="text-xs">
                  Add knowledge bases to give your agent more context. Manage them in the menu.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button variant="outline" size="sm" className="w-full" data-testid="button-add-knowledge">
                  <Plus className="w-3 h-3" />
                  Add
                </Button>
                <p className="text-xs text-muted-foreground mt-4 text-center">
                  No knowledge bases connected
                </p>
              </CardContent>
            </Card>
          </TabsContent>
        </div>
      </Tabs>

      {/* Footer Actions */}
      <div className="border-t border-border p-4">
        <Button
          variant="destructive"
          size="sm"
          className="w-full"
          onClick={() => {
            if (confirm("Êtes-vous sûr de vouloir supprimer ce nœud ?")) {
              deleteNodeMutation.mutate();
            }
          }}
          disabled={deleteNodeMutation.isPending}
          data-testid="button-delete-node"
        >
          <Trash2 className="w-3 h-3" />
          {deleteNodeMutation.isPending ? "Suppression..." : "Supprimer ce nœud"}
        </Button>
      </div>
    </div>
  );
}
