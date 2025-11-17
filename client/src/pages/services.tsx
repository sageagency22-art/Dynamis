import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { 
  Phone, 
  Calendar, 
  MessageSquare, 
  Users, 
  Zap,
  BarChart,
  Settings,
  Clock,
  Sparkles,
  Shield,
  Globe,
  Headphones
} from "lucide-react";
import { Link } from "wouter";
import dynamisLogo from "@assets/DYNAMIS_1763384295943.png";

export default function Services() {
  const features = [
    {
      icon: Phone,
      title: "Réception d'appels intelligente",
      description: "Votre agent IA répond automatiquement à tous vos appels 24/7, avec une voix naturelle et une compréhension contextuelle avancée."
    },
    {
      icon: Calendar,
      title: "Prise de rendez-vous automatique",
      description: "Synchronisation avec votre calendrier (Google Calendar, Outlook) pour gérer vos disponibilités et réserver automatiquement."
    },
    {
      icon: MessageSquare,
      title: "Qualification de leads",
      description: "Pose les bonnes questions pour qualifier vos prospects, collecte les informations clés et transfère les leads chauds."
    },
    {
      icon: Users,
      title: "Support client 24/7",
      description: "Répond aux questions fréquentes, guide vos clients, et transfère les demandes complexes à votre équipe."
    },
    {
      icon: Zap,
      title: "Intégrations natives",
      description: "Connectez Dynamis à vos outils préférés : CRM, calendriers, messagerie, Google Sheets, Notion, et plus encore."
    },
    {
      icon: BarChart,
      title: "Analytics détaillées",
      description: "Suivez toutes vos conversations, analysez les performances, et optimisez votre agent vocal avec des données précises."
    },
    {
      icon: Settings,
      title: "Configuration sans code",
      description: "Interface visuelle intuitive pour créer des scénarios de conversation complexes sans aucune compétence technique."
    },
    {
      icon: Clock,
      title: "Transfert intelligent",
      description: "L'agent peut transférer l'appel vers vous ou votre équipe selon des règles personnalisables (horaires, urgence, sujet)."
    },
    {
      icon: Sparkles,
      title: "IA de pointe",
      description: "Utilise les meilleurs modèles d'IA (OpenAI GPT-4, Anthropic Claude) pour des conversations naturelles et pertinentes."
    },
    {
      icon: Shield,
      title: "Sécurité & conformité",
      description: "Vos données sont chiffrées et stockées de manière sécurisée. Conformité RGPD garantie."
    },
    {
      icon: Globe,
      title: "Multi-langues",
      description: "Support de plus de 30 langues pour servir vos clients internationaux avec la même qualité."
    },
    {
      icon: Headphones,
      title: "Voix ultra-réalistes",
      description: "Choisissez parmi 55+ voix premium (ElevenLabs, OpenAI, Google) pour une expérience vocale professionnelle."
    }
  ];

  const useCases = [
    {
      title: "Prise de rendez-vous",
      description: "Automatisez 100% de vos réservations. L'agent consulte votre calendrier, propose des créneaux, et confirme les rendez-vous instantanément.",
      benefits: ["Disponible 24/7", "Zéro appel manqué", "Synchronisation temps réel"]
    },
    {
      title: "Qualification de leads",
      description: "Identifiez automatiquement vos meilleurs prospects. L'agent pose les questions clés et transfère uniquement les leads qualifiés.",
      benefits: ["Économie de temps", "Meilleure conversion", "Données structurées"]
    },
    {
      title: "Service client",
      description: "Répondez instantanément aux questions courantes de vos clients. Réduisez la charge de votre support tout en améliorant la satisfaction.",
      benefits: ["Réponses instantanées", "Disponibilité permanente", "Escalade intelligente"]
    }
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-border bg-background/95 backdrop-blur">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <Link href="/">
              <img 
                src={dynamisLogo} 
                alt="Dynamis" 
                className="h-8 cursor-pointer"
                data-testid="logo-dynamis"
              />
            </Link>
            
            <nav className="hidden md:flex items-center gap-8">
              <Link href="/services" className="text-sm font-medium text-foreground transition-colors cursor-pointer" data-testid="nav-services">
                Services
              </Link>
              <Link href="/secteurs" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors cursor-pointer" data-testid="nav-secteurs">
                Secteurs
              </Link>
              <Link href="/pricing" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors cursor-pointer" data-testid="nav-pricing">
                Tarification
              </Link>
              <Link href="/ressources" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors cursor-pointer" data-testid="nav-ressources">
                Ressources
              </Link>
            </nav>
            
            <div className="flex items-center gap-3">
              <Link href="/login">
                <Button variant="outline" data-testid="button-login">
                  Connexion
                </Button>
              </Link>
              <Link href="/contact">
                <Button data-testid="button-contact">
                  Nous contacter
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="py-20 lg:py-32">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-4xl mx-auto">
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight mb-6">
              Une plateforme complète pour
              <span className="block text-primary mt-2">automatiser vos interactions vocales</span>
            </h1>
            <p className="text-lg sm:text-xl text-muted-foreground mb-8 max-w-2xl mx-auto">
              Dynamis transforme la façon dont vous gérez vos appels téléphoniques. Créez des agents vocaux IA qui comprennent, répondent et agissent comme votre équipe.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link href="/contact">
                <Button size="lg" data-testid="button-demo">
                  Planifier une démo
                </Button>
              </Link>
              <Link href="/pricing">
                <Button size="lg" variant="outline" data-testid="button-pricing">
                  Voir les tarifs
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Fonctionnalités principales */}
      <section className="py-20 bg-muted/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold mb-4">
              Tout ce dont vous avez besoin
            </h2>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              Une suite complète de fonctionnalités pour automatiser et optimiser vos communications
            </p>
          </div>
          
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {features.map((feature, index) => (
              <Card key={index} className="hover-elevate" data-testid={`feature-card-${index}`}>
                <CardContent className="p-6">
                  <feature.icon className="h-10 w-10 text-primary mb-4" />
                  <h3 className="text-xl font-semibold mb-2">{feature.title}</h3>
                  <p className="text-muted-foreground">{feature.description}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Cas d'usage */}
      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold mb-4">
              Comment utiliser Dynamis
            </h2>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              Des solutions adaptées à vos besoins métier
            </p>
          </div>
          
          <div className="grid md:grid-cols-3 gap-8">
            {useCases.map((useCase, index) => (
              <Card key={index} data-testid={`usecase-card-${index}`}>
                <CardContent className="p-8">
                  <h3 className="text-2xl font-bold mb-4">{useCase.title}</h3>
                  <p className="text-muted-foreground mb-6">{useCase.description}</p>
                  <div className="space-y-3">
                    {useCase.benefits.map((benefit, idx) => (
                      <div key={idx} className="flex items-start gap-3">
                        <div className="h-5 w-5 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                          <div className="h-2 w-2 rounded-full bg-primary" />
                        </div>
                        <span className="text-sm">{benefit}</span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Final */}
      <section className="py-20 bg-primary text-primary-foreground">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl sm:text-4xl font-bold mb-4">
            Prêt à transformer votre service client ?
          </h2>
          <p className="text-lg mb-8 opacity-90">
            Rejoignez les entreprises qui ont déjà automatisé leurs appels avec Dynamis
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/contact">
              <Button size="lg" variant="secondary" data-testid="button-cta-contact">
                Planifier une démo gratuite
              </Button>
            </Link>
            <Link href="/pricing">
              <Button size="lg" variant="outline" className="border-primary-foreground text-primary-foreground hover:bg-primary-foreground hover:text-primary" data-testid="button-cta-pricing">
                Découvrir les tarifs
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center text-muted-foreground">
          <p>© 2024 Dynamis. Tous droits réservés.</p>
        </div>
      </footer>
    </div>
  );
}
