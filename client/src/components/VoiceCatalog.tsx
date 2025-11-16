import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Check, Volume2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface Voice {
  id: string;
  name: string;
  provider: string;
  gender: string;
  age: string;
  language: string;
  languageCode: string;
  description: string;
  tags: string[];
  accent?: string;
  sampleUrl?: string;
}

interface VoiceCatalogProps {
  provider?: string;
  selectedVoiceId?: string;
  onSelectVoice: (voiceId: string) => void;
}

export function VoiceCatalog({ provider, selectedVoiceId, onSelectVoice }: VoiceCatalogProps) {
  const { data: voices, isLoading } = useQuery<Voice[]>({
    queryKey: ["/api/voices", provider ? { provider } : {}],
    enabled: !!provider,
  });

  if (!provider) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        <Volume2 className="h-12 w-12 mx-auto mb-3 opacity-50" />
        <p>Sélectionnez un provider vocal pour voir les voix disponibles</p>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {[...Array(6)].map((_, i) => (
          <Card key={i}>
            <CardContent className="p-4">
              <Skeleton className="h-20 w-full" />
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  if (!voices || voices.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        <p>Aucune voix disponible pour ce provider</p>
      </div>
    );
  }

  return (
    <ScrollArea className="h-[500px] pr-4">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {voices.map((voice) => {
          const isSelected = selectedVoiceId === voice.id;
          
          return (
            <Card
              key={voice.id}
              className={cn(
                "cursor-pointer transition-all hover-elevate active-elevate-2",
                isSelected && "ring-2 ring-primary"
              )}
              onClick={() => onSelectVoice(voice.id)}
              data-testid={`voice-card-${voice.id}`}
            >
              <CardContent className="p-4 space-y-3">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <h4 className="font-medium">{voice.name}</h4>
                      {isSelected && (
                        <Check className="h-4 w-4 text-primary" data-testid="voice-selected-icon" />
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground mb-2">
                      {voice.description}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1">
                  <Badge variant="secondary" className="text-xs">
                    {voice.gender}
                  </Badge>
                  <Badge variant="secondary" className="text-xs">
                    {voice.age}
                  </Badge>
                  {voice.accent && (
                    <Badge variant="secondary" className="text-xs">
                      {voice.accent}
                    </Badge>
                  )}
                </div>

                <div className="flex flex-wrap gap-1">
                  {voice.tags.slice(0, 3).map((tag) => (
                    <Badge key={tag} variant="outline" className="text-xs">
                      {tag}
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </ScrollArea>
  );
}
