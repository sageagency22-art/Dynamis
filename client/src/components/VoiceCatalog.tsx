import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Check, Volume2, Play, Loader2 } from "lucide-react";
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
  popular?: boolean;
  sampleText?: string;
}

interface VoiceCatalogProps {
  provider?: string;
  selectedVoiceId?: string;
  onSelectVoice: (voiceId: string) => void;
}

export function VoiceCatalog({ provider, selectedVoiceId, onSelectVoice }: VoiceCatalogProps) {
  const [genderFilter, setGenderFilter] = useState<string>("all");
  const [ageFilter, setAgeFilter] = useState<string>("all");
  const [languageFilter, setLanguageFilter] = useState<string>("all");
  const [playingVoice, setPlayingVoice] = useState<string | null>(null);

  const { data: voices, isLoading } = useQuery<Voice[]>({
    queryKey: [`/api/voices?provider=${provider}`],
    enabled: !!provider,
  });

  // Filtrer les voix
  const filteredVoices = voices?.filter((voice) => {
    if (genderFilter !== "all" && voice.gender !== genderFilter) return false;
    if (ageFilter !== "all" && voice.age !== ageFilter) return false;
    if (languageFilter !== "all" && voice.languageCode !== languageFilter) return false;
    return true;
  }) || [];

  // Obtenir les langues uniques
  const uniqueLanguages = Array.from(new Set(voices?.map(v => v.languageCode) || []));

  const handlePlayPreview = async (voice: Voice) => {
    setPlayingVoice(voice.id);
    // TODO: Implémenter la génération et lecture du preview audio
    // Pour l'instant, simulons un délai
    setTimeout(() => {
      setPlayingVoice(null);
    }, 2000);
  };

  if (!provider) {
    return (
      <div className="text-center py-12 text-muted-foreground">
        <Volume2 className="h-12 w-12 mx-auto mb-3 opacity-50" />
        <p className="text-sm">Sélectionnez un provider vocal pour voir les voix disponibles</p>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="space-y-3">
        {[...Array(6)].map((_, i) => (
          <Skeleton key={i} className="h-14 w-full" />
        ))}
      </div>
    );
  }

  if (!voices || voices.length === 0) {
    return (
      <div className="text-center py-12 text-muted-foreground">
        <p className="text-sm">Aucune voix disponible pour ce provider</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Filtres */}
      <div className="flex flex-wrap gap-3">
        <Select value={genderFilter} onValueChange={setGenderFilter}>
          <SelectTrigger className="w-[140px]" data-testid="filter-gender">
            <SelectValue placeholder="Genre" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tous les genres</SelectItem>
            <SelectItem value="female">Femme</SelectItem>
            <SelectItem value="male">Homme</SelectItem>
            <SelectItem value="neutral">Neutre</SelectItem>
          </SelectContent>
        </Select>

        <Select value={ageFilter} onValueChange={setAgeFilter}>
          <SelectTrigger className="w-[140px]" data-testid="filter-age">
            <SelectValue placeholder="Âge" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tous les âges</SelectItem>
            <SelectItem value="young">Jeune</SelectItem>
            <SelectItem value="middle">Adulte</SelectItem>
            <SelectItem value="senior">Senior</SelectItem>
          </SelectContent>
        </Select>

        <Select value={languageFilter} onValueChange={setLanguageFilter}>
          <SelectTrigger className="w-[140px]" data-testid="filter-language">
            <SelectValue placeholder="Langue" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Toutes langues</SelectItem>
            {uniqueLanguages.map((lang) => (
              <SelectItem key={lang} value={lang}>
                {lang === 'multi' ? 'Multilingue' : lang.toUpperCase()}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {(genderFilter !== "all" || ageFilter !== "all" || languageFilter !== "all") && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setGenderFilter("all");
              setAgeFilter("all");
              setLanguageFilter("all");
            }}
            data-testid="button-clear-filters"
          >
            Réinitialiser
          </Button>
        )}
      </div>

      {/* Compteur de résultats */}
      <div className="text-sm text-muted-foreground">
        {filteredVoices.length} voix disponibles
      </div>

      {/* Liste compacte des voix */}
      <ScrollArea className="h-[450px] pr-4">
        <div className="space-y-2">
          {filteredVoices.map((voice) => {
            const isSelected = selectedVoiceId === voice.id;
            const isPlaying = playingVoice === voice.id;
            
            return (
              <div
                key={voice.id}
                className={cn(
                  "flex items-center gap-3 p-3 rounded-md border cursor-pointer transition-all hover-elevate",
                  isSelected && "ring-2 ring-primary bg-accent/50"
                )}
                onClick={() => onSelectVoice(voice.id)}
                data-testid={`voice-card-${voice.id}`}
              >
                {/* Icône de sélection */}
                <div className="flex-shrink-0 w-5 h-5">
                  {isSelected && (
                    <Check className="h-5 w-5 text-primary" data-testid="voice-selected-icon" />
                  )}
                </div>

                {/* Informations de la voix */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <h4 className="font-medium text-sm truncate">{voice.name}</h4>
                    {voice.popular && (
                      <Badge variant="secondary" className="text-xs px-1.5 py-0">
                        Populaire
                      </Badge>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground truncate">
                    {voice.description}
                  </p>
                </div>

                {/* Badges compacts */}
                <div className="flex items-center gap-1.5 flex-shrink-0">
                  <Badge variant="outline" className="text-xs px-1.5 py-0">
                    {voice.gender === 'male' ? '👨' : voice.gender === 'female' ? '👩' : '⚪'}
                  </Badge>
                  <Badge variant="outline" className="text-xs px-1.5 py-0">
                    {voice.age === 'young' ? '🧒' : voice.age === 'senior' ? '👴' : '🧑'}
                  </Badge>
                  {voice.accent && (
                    <Badge variant="outline" className="text-xs px-1.5 py-0">
                      {voice.accent}
                    </Badge>
                  )}
                </div>

                {/* Bouton play */}
                <Button
                  size="icon"
                  variant="ghost"
                  className="flex-shrink-0"
                  onClick={(e) => {
                    e.stopPropagation();
                    handlePlayPreview(voice);
                  }}
                  disabled={isPlaying}
                  data-testid={`button-play-${voice.id}`}
                >
                  {isPlaying ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Play className="h-4 w-4" />
                  )}
                </Button>
              </div>
            );
          })}
        </div>
      </ScrollArea>

      {filteredVoices.length === 0 && (
        <div className="text-center py-8 text-muted-foreground">
          <p className="text-sm">Aucune voix ne correspond aux filtres sélectionnés</p>
        </div>
      )}
    </div>
  );
}
