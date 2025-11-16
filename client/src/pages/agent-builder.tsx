import { useEffect, useState, useCallback } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { isUnauthorizedError } from "@/lib/authUtils";
import { useLocation, useRoute } from "wouter";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowLeft, Play, Rocket, Plus } from "lucide-react";
import {
  ReactFlow,
  Controls,
  Background,
  BackgroundVariant,
  useNodesState,
  useEdgesState,
  addEdge,
  Connection,
  Node,
  Edge,
  NodeProps,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import type { Agent, AgentNode } from "@shared/schema";
import { NodeConfigPanel } from "@/components/NodeConfigPanel";
import { VoiceCatalog } from "@/components/VoiceCatalog";
import { cn } from "@/lib/utils";

export default function AgentBuilder() {
  const { toast } = useToast();
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const [, params] = useRoute("/agents/:id");
  const [, setLocation] = useLocation();
  const [activeTab, setActiveTab] = useState("agent");
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);

  const agentId = params?.id;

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

  const { data: agent, isLoading } = useQuery<Agent>({
    queryKey: ["/api/agents", agentId],
    enabled: !!agentId,
  });

  const { data: agentNodes } = useQuery<AgentNode[]>({
    queryKey: ["/api/agents", agentId, "nodes"],
    enabled: !!agentId,
  });

  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);

  // Sync nodes from backend when agentNodes query resolves
  useEffect(() => {
    if (agentNodes) {
      const flowNodes: Node[] = agentNodes.map(node => ({
        id: node.id,
        type: node.type === "start" ? "input" : "default",
        position: { x: node.positionX, y: node.positionY },
        data: { label: node.label, type: node.type },
      }));
      setNodes(flowNodes);

      // TODO: Load edges from backend when edge persistence is implemented
      // For now, we'll keep empty edges
    }
  }, [agentNodes, setNodes]);

  const onConnect = useCallback(
    (connection: Connection) => setEdges((eds) => addEdge(connection, eds)),
    [setEdges]
  );

  const updateAgentMutation = useMutation({
    mutationFn: async (data: Partial<Agent>) => {
      return await apiRequest("PATCH", `/api/agents/${agentId}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/agents", agentId] });
      toast({
        title: "Agent mis à jour",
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
        description: "Impossible de mettre à jour l'agent.",
        variant: "destructive",
      });
    },
  });

  const createNodeMutation = useMutation({
    mutationFn: async (data: { label: string; type: string; positionX: number; positionY: number }) => {
      return await apiRequest("POST", `/api/agents/${agentId}/nodes`, data);
    },
    onMutate: async (newNodeData) => {
      // Optimistic update: add node to local state immediately
      const tempId = `temp-${Date.now()}`;
      const optimisticNode: Node = {
        id: tempId,
        type: "default",
        position: { x: newNodeData.positionX, y: newNodeData.positionY },
        data: { label: newNodeData.label, type: newNodeData.type },
      };
      setNodes((nds) => [...nds, optimisticNode]);
      return { tempId };
    },
    onSuccess: (newNode, variables, context) => {
      // Remove temp node and let the backend data take over
      if (context?.tempId) {
        setNodes((nds) => nds.filter((n) => n.id !== context.tempId));
      }
      queryClient.invalidateQueries({ queryKey: ["/api/agents", agentId, "nodes"] });
      toast({
        title: "Étape ajoutée",
        description: "La nouvelle étape a été créée.",
      });
    },
    onError: (_error, _variables, context) => {
      // Remove temp node on error
      if (context?.tempId) {
        setNodes((nds) => nds.filter((n) => n.id !== context.tempId));
      }
      toast({
        title: "Erreur",
        description: "Impossible de créer l'étape.",
        variant: "destructive",
      });
    },
  });

  const updateNodeMutation = useMutation({
    mutationFn: async ({ nodeId, data }: { nodeId: string; data: { positionX?: number; positionY?: number; label?: string } }) => {
      return await apiRequest("PATCH", `/api/nodes/${nodeId}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/agents", agentId, "nodes"] });
    },
    onError: () => {
      toast({
        title: "Erreur",
        description: "Impossible de mettre à jour l'étape.",
        variant: "destructive",
      });
    },
  });

  // Save node positions when they change
  const handleNodeDragStop = useCallback((_event: any, node: Node) => {
    updateNodeMutation.mutate({
      nodeId: node.id,
      data: {
        positionX: node.position.x,
        positionY: node.position.y,
      },
    });
  }, [updateNodeMutation]);

  if (authLoading || !isAuthenticated || isLoading || !agent) {
    return (
      <div className="flex flex-col h-screen">
        <div className="h-14 border-b border-border px-4 flex items-center justify-between bg-background">
          <div className="flex items-center gap-4">
            <Skeleton className="h-9 w-9 rounded" />
            <Skeleton className="h-6 w-48" />
          </div>
          <div className="flex items-center gap-2">
            <Skeleton className="h-9 w-24" />
            <Skeleton className="h-9 w-28" />
          </div>
        </div>
        <div className="flex-1 flex">
          <div className="w-80 border-r border-border bg-card p-6">
            <Skeleton className="h-10 w-full mb-6" />
            <div className="space-y-4">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="space-y-2">
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-10 w-full" />
                </div>
              ))}
            </div>
          </div>
          <div className="flex-1 bg-muted/30">
            <div className="h-full w-full flex items-center justify-center">
              <div className="text-center space-y-2">
                <Skeleton className="h-6 w-32 mx-auto" />
                <Skeleton className="h-4 w-48 mx-auto" />
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen">
      {/* Top Navbar */}
      <div className="h-14 border-b border-border px-4 flex items-center justify-between bg-background">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setLocation("/agents")}
            data-testid="button-back"
          >
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <div className="flex items-center gap-3">
            <h1 className="text-lg font-semibold">{agent.name}</h1>
            <Badge variant={agent.status === "deployed" ? "default" : "secondary"}>
              {agent.status === "deployed" ? "Déployé" : "Construction"}
            </Badge>
            <div className="flex items-center gap-1 text-xs text-muted-foreground font-mono">
              <span>{agent.costPerMinute?.toFixed(2)} €/min</span>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" data-testid="button-test-agent">
            <Play className="w-4 h-4" />
            Tester
          </Button>
          <Button
            onClick={() => updateAgentMutation.mutate({ status: "deployed" })}
            data-testid="button-deploy"
          >
            <Rocket className="w-4 h-4" />
            Déployer
          </Button>
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* Canvas Area - Only show when not on settings tabs */}
        {!selectedNodeId && (activeTab === "voice" || activeTab === "data" || activeTab === "advanced" || activeTab === "analytics" || activeTab === "share" || activeTab === "variables") ? null : (
          <div className="flex-1 relative bg-muted/5" style={{ width: '100%', height: '100%' }}>
            <ReactFlow
              nodes={nodes}
              edges={edges}
              onNodesChange={onNodesChange}
              onEdgesChange={onEdgesChange}
              onConnect={onConnect}
              onNodeDragStop={handleNodeDragStop}
              onNodeClick={(_, node) => setSelectedNodeId(node.id)}
              onPaneClick={() => setSelectedNodeId(null)}
              fitView
            >
              <Controls />
              <Background variant={BackgroundVariant.Dots} gap={20} size={1} />
            </ReactFlow>
            
            {/* Add Node Button */}
            {activeTab === "agent" && !selectedNodeId && (
              <div className="absolute bottom-6 left-6 z-10">
                <Button
                  onClick={() => {
                    const newNode = {
                      label: "Nouvelle étape",
                      type: "default",
                      positionX: 250,
                      positionY: nodes.length * 150 + 50,
                    };
                    createNodeMutation.mutate(newNode);
                  }}
                  disabled={createNodeMutation.isPending}
                  data-testid="button-add-node"
                >
                  <Plus className="w-4 h-4" />
                  {createNodeMutation.isPending ? "Ajout..." : "Ajouter une étape"}
                </Button>
              </div>
            )}
          </div>
        )}

        {/* Configuration Panel */}
        <div className={cn(
          "border-l border-border bg-background overflow-y-auto",
          !selectedNodeId && (activeTab === "voice" || activeTab === "data" || activeTab === "advanced" || activeTab === "analytics" || activeTab === "share" || activeTab === "variables") ? "flex-1" : "w-96"
        )}>
          {selectedNodeId ? (
            <NodeConfigPanel
              agentId={agentId!}
              nodeId={selectedNodeId}
              onClose={() => setSelectedNodeId(null)}
            />
          ) : (
            <Tabs value={activeTab} onValueChange={setActiveTab} className="h-full">
              <TabsList className="w-full justify-start rounded-none border-b border-border p-0 h-auto">
                {["agent", "voice", "data", "advanced", "analytics", "share", "variables"].map((tab) => (
                  <TabsTrigger
                    key={tab}
                    value={tab}
                    className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary capitalize"
                    data-testid={`tab-${tab}`}
                  >
                    {tab === "analytics" ? "Post-call" : tab}
                  </TabsTrigger>
                ))}
              </TabsList>

            <TabsContent value="agent" className="p-4 space-y-4">
              <div className="space-y-2">
                <Label htmlFor="agent-name">Nom de l'agent</Label>
                <Input
                  id="agent-name"
                  defaultValue={agent.name}
                  onBlur={(e) => updateAgentMutation.mutate({ name: e.target.value })}
                  data-testid="input-name"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="welcome-message">Message d'accueil</Label>
                <Textarea
                  id="welcome-message"
                  placeholder="Bonjour, je suis votre assistant virtuel..."
                  defaultValue={agent.welcomeMessage || ""}
                  onBlur={(e) => updateAgentMutation.mutate({ welcomeMessage: e.target.value })}
                  data-testid="input-welcome"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="model">Modèle IA</Label>
                <Select
                  defaultValue={agent.model || "gpt-4o"}
                  onValueChange={(value) => updateAgentMutation.mutate({ model: value })}
                >
                  <SelectTrigger id="model" data-testid="select-model">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="gpt-4o">GPT-4o</SelectItem>
                    <SelectItem value="gpt-5">GPT-5</SelectItem>
                    <SelectItem value="gemini-pro">Gemini Pro</SelectItem>
                    <SelectItem value="claude-3">Claude 3</SelectItem>
                    <SelectItem value="mistral-large">Mistral Large</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="system-prompt">Prompt système</Label>
                <Textarea
                  id="system-prompt"
                  placeholder="Tu es un assistant professionnel et courtois..."
                  className="min-h-32"
                  defaultValue={agent.systemPrompt || ""}
                  onBlur={(e) => updateAgentMutation.mutate({ systemPrompt: e.target.value })}
                  data-testid="input-prompt"
                />
              </div>
            </TabsContent>

            <TabsContent value="voice" className="p-4 space-y-6">
              <div className="space-y-2">
                <Label htmlFor="voice-provider">Provider vocal</Label>
                <Select
                  value={agent.voiceProvider || "elevenlabs"}
                  onValueChange={(value) => {
                    updateAgentMutation.mutate({ voiceProvider: value, voiceId: undefined });
                  }}
                >
                  <SelectTrigger id="voice-provider" data-testid="select-voice-provider">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="elevenlabs">ElevenLabs</SelectItem>
                    <SelectItem value="azure">Microsoft Azure</SelectItem>
                    <SelectItem value="openai">OpenAI</SelectItem>
                    <SelectItem value="google">Google Cloud</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Catalogue de voix</Label>
                <VoiceCatalog
                  provider={agent.voiceProvider || "elevenlabs"}
                  selectedVoiceId={agent.voiceId || undefined}
                  onSelectVoice={(voiceId) => updateAgentMutation.mutate({ voiceId })}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="transcription-provider">Transcription</Label>
                <Select
                  defaultValue={agent.transcriptionProvider || "deepgram"}
                  onValueChange={(value) => updateAgentMutation.mutate({ transcriptionProvider: value })}
                >
                  <SelectTrigger id="transcription-provider">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="deepgram">Deepgram</SelectItem>
                    <SelectItem value="azure">Azure</SelectItem>
                    <SelectItem value="gladia">Gladia</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="language">Langue</Label>
                <Select
                  defaultValue={agent.language || "fr-FR"}
                  onValueChange={(value) => updateAgentMutation.mutate({ language: value })}
                >
                  <SelectTrigger id="language">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="fr-FR">Français (France)</SelectItem>
                    <SelectItem value="en-US">English (US)</SelectItem>
                    <SelectItem value="en-GB">English (UK)</SelectItem>
                    <SelectItem value="es-ES">Español</SelectItem>
                    <SelectItem value="de-DE">Deutsch</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </TabsContent>

            <TabsContent value="data" className="p-4 space-y-4">
              <div className="space-y-2">
                <Label htmlFor="webhook-url">Webhook URL</Label>
                <Input
                  id="webhook-url"
                  type="url"
                  placeholder="https://..."
                  defaultValue={agent.webhookUrl || ""}
                  onBlur={(e) => updateAgentMutation.mutate({ webhookUrl: e.target.value })}
                />
              </div>
              <p className="text-xs text-muted-foreground">
                Recevez les données de chaque appel en temps réel.
              </p>
            </TabsContent>

            <TabsContent value="advanced" className="p-4 space-y-4">
              <div className="space-y-2">
                <Label htmlFor="max-duration">Durée max (secondes)</Label>
                <Input
                  id="max-duration"
                  type="number"
                  defaultValue={agent.maxCallDuration || 600}
                  onBlur={(e) => updateAgentMutation.mutate({ maxCallDuration: parseInt(e.target.value) })}
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label htmlFor="interruption">Interruption</Label>
                  <p className="text-xs text-muted-foreground">
                    Permettre à l'utilisateur d'interrompre
                  </p>
                </div>
                <Switch
                  id="interruption"
                  defaultChecked={agent.interruptionEnabled ?? true}
                  onCheckedChange={(checked) => updateAgentMutation.mutate({ interruptionEnabled: checked })}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="silence-timeout">Timeout silence (secondes)</Label>
                <Input
                  id="silence-timeout"
                  type="number"
                  defaultValue={agent.silenceTimeout || 5}
                  onBlur={(e) => updateAgentMutation.mutate({ silenceTimeout: parseInt(e.target.value) })}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="silence-prompt">Relance si silence</Label>
                <Textarea
                  id="silence-prompt"
                  placeholder="Êtes-vous toujours là ?"
                  defaultValue={agent.silencePrompt || ""}
                  onBlur={(e) => updateAgentMutation.mutate({ silencePrompt: e.target.value })}
                />
              </div>
            </TabsContent>

            <TabsContent value="analytics" className="p-4 space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Questions d'analyse</CardTitle>
                  <CardDescription>
                    L'IA extraira ces informations après chaque appel
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Button variant="outline" size="sm" className="w-full">
                    <Plus className="w-3 h-3" />
                    Ajouter une question
                  </Button>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="share" className="p-4 space-y-4">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label htmlFor="public-page">Page publique</Label>
                  <p className="text-xs text-muted-foreground">
                    Partager une démo de votre agent
                  </p>
                </div>
                <Switch
                  id="public-page"
                  defaultChecked={agent.publicPageEnabled ?? false}
                  onCheckedChange={(checked) => updateAgentMutation.mutate({ publicPageEnabled: checked })}
                />
              </div>
              {agent.publicPageEnabled && (
                <div className="p-3 bg-muted rounded-lg text-sm font-mono break-all">
                  {window.location.origin}/public/{agent.publicPageUrl || agent.id}
                </div>
              )}
            </TabsContent>

            <TabsContent value="variables" className="p-4 space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Variables globales</CardTitle>
                  <CardDescription>
                    Définir et initialiser les variables
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Button variant="outline" size="sm" className="w-full">
                    <Plus className="w-3 h-3" />
                    Ajouter une variable
                  </Button>
                </CardContent>
              </Card>
            </TabsContent>
            </Tabs>
          )}
        </div>
      </div>
    </div>
  );
}
