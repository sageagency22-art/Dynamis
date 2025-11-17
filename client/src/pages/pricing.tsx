import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Check, Sparkles } from "lucide-react";
import { Link } from "wouter";
import dynamisLogo from "@assets/DYNAMIS_1763384295943.png";

export default function Pricing() {
  const plans = [
    {
      name: "Essentiel",
      price: "129",
      description: "Idéal pour les petites organisations avec un usage limité",
      popular: false,
      features: [
        "500 minutes incluses, puis 0.20€ / minute",
        "5 appels simultanés",
        "1 numéro inclus",
        "3 intégrations natives incluses",
        "Catalogue de 2000 intégrations natives",
        "Elastic trunk SIP",
        "Accès aux partenaires d'implémentation Rounded",
        "Support communautaire (Discord)"
      ]
    },
    {
      name: "Pro",
      price: "489",
      description: "Idéal pour les entreprises avec des volumes d'appels modérés",
      popular: true,
      features: [
        "Tout du plan Essentiel",
        "2000 minutes incluses, puis 0.15€ / minute",
        "20 appels simultanés",
        "5 numéros inclus",
        "5 intégrations natives incluses",
        "Team management",
        "Support par ticket"
      ]
    },
    {
      name: "Plus",
      price: "1189",
      description: "Idéal pour les entreprises qui comptent sur leurs agents vocaux au quotidien",
      popular: false,
      features: [
        "Tout du plan Pro",
        "7000 minutes incluses, puis 0.13€ / minute",
        "10 numéros inclus",
        "50 appels simultanés",
        "20 intégrations natives incluses",
        "Channel slack dédié",
        "Ingénieur solution Rounded",
        "Custom Trunk SIP disponible"
      ]
    },
    {
      name: "Corporate",
      price: "Sur mesure",
      description: "Pour des volumes importants et du support dédié",
      popular: false,
      features: [
        "Tout du plan Plus",
        "Prix à la minute (aussi bas que 0.07€ / minute)",
        "Garantie de niveau de service (SLA)",
        "Déploiements on-premise",
        "Intégrations aux ERPs sur demande"
      ]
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
            <div className="flex items-center gap-4">
              <Link href="/login">
                <Button variant="outline" data-testid="button-login">
                  Connexion
                </Button>
              </Link>
              <Link href="/signup">
                <Button data-testid="button-signup">
                  Commencer
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="text-4xl sm:text-5xl font-bold tracking-tight mb-4">
            Tarifs <span className="text-primary">transparents</span>
          </h1>
          <p className="text-lg text-muted-foreground mb-12 max-w-2xl mx-auto">
            Choisissez le plan qui correspond à vos besoins. Tous nos plans incluent 15€ de crédits gratuits pour démarrer.
          </p>
        </div>
      </section>

      {/* Pricing Cards */}
      <section className="pb-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {plans.map((plan, index) => (
              <Card 
                key={index}
                className={`relative hover-elevate transition-all ${plan.popular ? 'border-primary border-2' : ''}`}
                data-testid={`pricing-card-${plan.name.toLowerCase()}`}
              >
                {plan.popular && (
                  <div className="absolute -top-4 left-1/2 -translate-x-1/2">
                    <div className="bg-primary text-primary-foreground px-4 py-1 rounded-full text-sm font-semibold flex items-center gap-1">
                      <Sparkles className="w-4 h-4" />
                      Populaire
                    </div>
                  </div>
                )}
                
                <CardHeader>
                  <CardTitle className="text-2xl">{plan.name}</CardTitle>
                  <div className="mt-4">
                    {plan.price === "Sur mesure" ? (
                      <div className="text-3xl font-bold">Sur mesure</div>
                    ) : (
                      <div>
                        <span className="text-4xl font-bold">{plan.price}€</span>
                        <span className="text-muted-foreground">/mois</span>
                      </div>
                    )}
                  </div>
                  <p className="text-sm text-muted-foreground mt-2">
                    {plan.description}
                  </p>
                </CardHeader>

                <CardContent>
                  <ul className="space-y-3 mb-6">
                    {plan.features.map((feature, featureIndex) => (
                      <li key={featureIndex} className="flex items-start gap-2">
                        <Check className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
                        <span className="text-sm">{feature}</span>
                      </li>
                    ))}
                  </ul>

                  {plan.price === "Sur mesure" ? (
                    <Button 
                      variant="outline" 
                      className="w-full"
                      data-testid="button-contact-corporate"
                    >
                      Nous contacter
                    </Button>
                  ) : (
                    <Link href="/signup">
                      <Button 
                        className="w-full"
                        variant={plan.popular ? "default" : "outline"}
                        data-testid={`button-select-${plan.name.toLowerCase()}`}
                      >
                        Commencer
                      </Button>
                    </Link>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ Pricing */}
      <section className="py-20 bg-muted/30">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-center mb-12">
            Questions sur la tarification
          </h2>

          <div className="space-y-6">
            <Card>
              <CardContent className="p-6">
                <h3 className="font-semibold mb-2">Comment fonctionne la tarification ?</h3>
                <p className="text-sm text-muted-foreground">
                  Vous payez un forfait mensuel qui inclut un certain nombre de minutes d'appel. Au-delà de ce forfait, vous payez uniquement les minutes supplémentaires utilisées au tarif indiqué.
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <h3 className="font-semibold mb-2">Puis-je changer de plan à tout moment ?</h3>
                <p className="text-sm text-muted-foreground">
                  Oui ! Vous pouvez upgrader ou downgrader votre plan à tout moment. Les changements prennent effet immédiatement et sont proratisés.
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <h3 className="font-semibold mb-2">Y a-t-il un engagement ?</h3>
                <p className="text-sm text-muted-foreground">
                  Non, nos abonnements sont sans engagement. Vous pouvez annuler à tout moment et ne serez facturé que pour le mois en cours.
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <h3 className="font-semibold mb-2">Que se passe-t-il si je dépasse mes minutes incluses ?</h3>
                <p className="text-sm text-muted-foreground">
                  Vous serez facturé automatiquement au tarif à la minute indiqué pour votre plan. Vous recevrez une notification par email lorsque vous atteignez 80% de votre forfait.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <Card className="bg-primary text-primary-foreground">
            <CardContent className="p-12 text-center">
              <h2 className="text-3xl font-bold mb-4">
                Prêt à démarrer ?
              </h2>
              <p className="text-primary-foreground/80 mb-8 text-lg">
                Profitez de 15€ de crédits gratuits pour tester notre plateforme
              </p>
              <Link href="/signup">
                <Button 
                  size="lg" 
                  variant="secondary"
                  data-testid="button-cta-signup-bottom"
                >
                  Créer mon compte gratuitement
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border bg-muted/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 text-center text-sm text-muted-foreground">
          <p>© 2025 Dynamis. Tous droits réservés.</p>
        </div>
      </footer>
    </div>
  );
}
