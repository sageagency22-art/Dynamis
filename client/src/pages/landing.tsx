import { Button } from "@/components/ui/button";
import { Bot, Mic, Zap, Users, TrendingUp, Shield } from "lucide-react";

export default function Landing() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted/20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <header className="py-6 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-primary">
              <Bot className="w-6 h-6 text-primary-foreground" />
            </div>
            <span className="text-xl font-semibold">MGX Voice AI</span>
          </div>
          <Button
            onClick={() => window.location.href = "/api/login"}
            data-testid="button-login"
          >
            Se connecter
          </Button>
        </header>

        {/* Hero Section */}
        <div className="py-20 lg:py-32">
          <div className="text-center max-w-4xl mx-auto">
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight mb-6">
              Créez vos agents vocaux IA
              <span className="block text-primary mt-2">sans code</span>
            </h1>
            <p className="text-lg sm:text-xl text-muted-foreground mb-8 max-w-2xl mx-auto">
              Une plateforme SaaS professionnelle pour concevoir, configurer et déployer
              des agents vocaux intelligents qui répondent à vos appels 24/7.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button
                size="lg"
                onClick={() => window.location.href = "/api/login"}
                data-testid="button-get-started"
              >
                Commencer gratuitement
              </Button>
              <Button size="lg" variant="outline">
                Découvrir la démo
              </Button>
            </div>
          </div>
        </div>

        {/* Features */}
        <div className="py-16 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 max-w-6xl mx-auto">
          {[
            {
              icon: Mic,
              title: "Interface visuelle intuitive",
              description: "Construisez vos workflows avec un éditeur visuel type n8n, sans écrire une ligne de code.",
            },
            {
              icon: Zap,
              title: "Déploiement instantané",
              description: "Testez et déployez vos agents en quelques clics. Connectez-les à vos numéros de téléphone.",
            },
            {
              icon: Users,
              title: "Intégrations natives",
              description: "Connectez Google Calendar, CRMs, Notion et plus de 100 applications tierces.",
            },
            {
              icon: TrendingUp,
              title: "Analytics avancées",
              description: "Suivez vos KPIs en temps réel : appels, durée, coûts, transcriptions complètes.",
            },
            {
              icon: Shield,
              title: "Sécurité & RGPD",
              description: "Données chiffrées, conformité RGPD, enregistrements auto-supprimés après 24h.",
            },
            {
              icon: Bot,
              title: "Multi-modèles IA",
              description: "Choisissez parmi GPT-4, GPT-5, Gemini, Claude pour chaque étape de conversation.",
            },
          ].map((feature, index) => (
            <div
              key={index}
              className="p-6 rounded-lg border border-border bg-card hover-elevate transition-all"
            >
              <div className="flex items-center justify-center w-12 h-12 rounded-lg bg-primary/10 mb-4">
                <feature.icon className="w-6 h-6 text-primary" />
              </div>
              <h3 className="text-lg font-semibold mb-2">{feature.title}</h3>
              <p className="text-sm text-muted-foreground">{feature.description}</p>
            </div>
          ))}
        </div>

        {/* CTA Section */}
        <div className="py-20 text-center">
          <div className="max-w-3xl mx-auto p-12 rounded-2xl border border-border bg-card">
            <h2 className="text-3xl font-bold mb-4">Prêt à transformer votre support client ?</h2>
            <p className="text-muted-foreground mb-8">
              Rejoignez les entreprises qui automatisent leur accueil téléphonique avec l'IA.
            </p>
            <Button
              size="lg"
              onClick={() => window.location.href = "/api/login"}
              data-testid="button-cta-login"
            >
              Créer mon premier agent
            </Button>
          </div>
        </div>

        {/* Footer */}
        <footer className="py-8 border-t border-border text-center text-sm text-muted-foreground">
          <p>© 2025 MGX Voice AI. Tous droits réservés.</p>
        </footer>
      </div>
    </div>
  );
}
