import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { 
  Scissors, 
  Stethoscope, 
  Briefcase,
  ShoppingCart,
  Home,
  GraduationCap,
  Car,
  Utensils
} from "lucide-react";
import { Link } from "wouter";
import dynamisLogo from "@assets/DYNAMIS_1763384295943.png";

export default function Secteurs() {
  const sectors = [
    {
      icon: Scissors,
      name: "Salons & Barbiers",
      description: "Automatisez vos prises de rendez-vous et libérez du temps pour vous concentrer sur vos clients.",
      features: [
        "Gestion des réservations 24/7",
        "Rappels automatiques",
        "Gestion des annulations",
        "Synchronisation calendrier"
      ],
      testimonial: {
        quote: "Je ne perds plus de temps au téléphone. Mes clients adorent pouvoir réserver même le soir.",
        author: "KARIM.B",
        role: "Propriétaire, Barber District"
      }
    },
    {
      icon: Stethoscope,
      name: "Santé & Bien-être",
      description: "Offrez à vos patients une expérience de réservation simple et accessible à tout moment.",
      features: [
        "Prise de rendez-vous médicaux",
        "Gestion des urgences",
        "Rappels de suivi",
        "Collecte d'informations patient"
      ],
      testimonial: {
        quote: "Dynamis filtre les demandes et ne me transfère que les cas urgents. C'est parfait.",
        author: "Dr. Sophie L.",
        role: "Médecin généraliste"
      }
    },
    {
      icon: Briefcase,
      name: "Services B2B",
      description: "Qualifiez vos leads automatiquement et ne manquez aucune opportunité commerciale.",
      features: [
        "Qualification de leads",
        "Prise de rendez-vous commerciaux",
        "Réponses aux demandes de devis",
        "Transfert vers commercial"
      ],
      testimonial: {
        quote: "Notre taux de conversion a augmenté de 40% depuis qu'on utilise Dynamis.",
        author: "Marc D.",
        role: "CEO, TechConsult"
      }
    },
    {
      icon: ShoppingCart,
      name: "E-commerce & Retail",
      description: "Supportez vos clients 24/7 et répondez instantanément à leurs questions sur vos produits.",
      features: [
        "Support produit",
        "Suivi de commandes",
        "Gestion des retours",
        "Recommandations personnalisées"
      ],
      testimonial: {
        quote: "Nos clients obtiennent des réponses instantanées, même le week-end. La satisfaction a explosé.",
        author: "Julie M.",
        role: "Responsable e-commerce"
      }
    },
    {
      icon: Home,
      name: "Immobilier",
      description: "Capturez chaque lead immobilier et organisez vos visites automatiquement.",
      features: [
        "Planification de visites",
        "Qualification de prospects",
        "Information sur les biens",
        "Suivi personnalisé"
      ],
      testimonial: {
        quote: "Je ne manque plus aucun prospect. L'agent pose toutes les bonnes questions.",
        author: "Thomas R.",
        role: "Agent immobilier"
      }
    },
    {
      icon: GraduationCap,
      name: "Éducation & Formation",
      description: "Simplifiez vos inscriptions et répondez aux questions des étudiants instantanément.",
      features: [
        "Gestion des inscriptions",
        "Information sur les cours",
        "Planification d'entretiens",
        "Support étudiant"
      ],
      testimonial: {
        quote: "Les parents peuvent s'informer et inscrire leurs enfants à toute heure. C'est révolutionnaire.",
        author: "Claire V.",
        role: "Directrice, École Montessori"
      }
    },
    {
      icon: Car,
      name: "Automobile & Services",
      description: "Gérez vos rendez-vous atelier et vos demandes de renseignements efficacement.",
      features: [
        "Prise de rendez-vous atelier",
        "Devis express",
        "Suivi de réparation",
        "Rappels d'entretien"
      ],
      testimonial: {
        quote: "L'agent prend tous les rendez-vous et collecte les infos véhicule. Mon équipe gagne 2h par jour.",
        author: "Patrick B.",
        role: "Gérant, Garage Auto+"
      }
    },
    {
      icon: Utensils,
      name: "Restauration",
      description: "Optimisez vos réservations de tables et gérez vos commandes à emporter.",
      features: [
        "Réservation de tables",
        "Commandes à emporter",
        "Gestion des allergies",
        "Confirmations automatiques"
      ],
      testimonial: {
        quote: "Plus besoin d'interrompre le service pour répondre au téléphone. Les réservations sont automatiques.",
        author: "Antoine F.",
        role: "Chef, Le Bistrot Moderne"
      }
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
              <Link href="/services" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors cursor-pointer" data-testid="nav-services">
                Services
              </Link>
              <Link href="/secteurs" className="text-sm font-medium text-foreground transition-colors cursor-pointer" data-testid="nav-secteurs">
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
              Des solutions adaptées à
              <span className="block text-primary mt-2">votre secteur d'activité</span>
            </h1>
            <p className="text-lg sm:text-xl text-muted-foreground mb-8 max-w-2xl mx-auto">
              Découvrez comment Dynamis transforme les communications de milliers d'entreprises dans tous les secteurs
            </p>
          </div>
        </div>
      </section>

      {/* Secteurs */}
      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="space-y-20">
            {sectors.map((sector, index) => (
              <div key={index} className={`grid md:grid-cols-2 gap-12 items-center ${index % 2 === 1 ? 'md:flex-row-reverse' : ''}`}>
                <div className={index % 2 === 1 ? 'md:order-2' : ''}>
                  <div className="flex items-center gap-4 mb-6">
                    <div className="h-14 w-14 rounded-lg bg-primary/10 flex items-center justify-center">
                      <sector.icon className="h-7 w-7 text-primary" />
                    </div>
                    <h2 className="text-3xl font-bold">{sector.name}</h2>
                  </div>
                  <p className="text-lg text-muted-foreground mb-6">{sector.description}</p>
                  <div className="space-y-3 mb-8">
                    {sector.features.map((feature, idx) => (
                      <div key={idx} className="flex items-center gap-3">
                        <div className="h-5 w-5 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                          <div className="h-2 w-2 rounded-full bg-primary" />
                        </div>
                        <span>{feature}</span>
                      </div>
                    ))}
                  </div>
                  <Link href="/contact">
                    <Button data-testid={`button-sector-${index}`}>
                      Discuter de mon projet
                    </Button>
                  </Link>
                </div>
                <div className={index % 2 === 1 ? 'md:order-1' : ''}>
                  <Card className="bg-muted/50" data-testid={`testimonial-card-${index}`}>
                    <CardContent className="p-8">
                      <p className="text-lg italic mb-6">"{sector.testimonial.quote}"</p>
                      <div className="flex items-center gap-3">
                        <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center">
                          <span className="text-lg font-bold text-primary">{sector.testimonial.author.charAt(0)}</span>
                        </div>
                        <div>
                          <p className="font-semibold">{sector.testimonial.author}</p>
                          <p className="text-sm text-muted-foreground">{sector.testimonial.role}</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Final */}
      <section className="py-20 bg-primary text-primary-foreground">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl sm:text-4xl font-bold mb-4">
            Votre secteur n'est pas listé ?
          </h2>
          <p className="text-lg mb-8 opacity-90">
            Nous adaptons Dynamis à tous les métiers. Contactez-nous pour discuter de votre projet spécifique.
          </p>
          <Link href="/contact">
            <Button size="lg" variant="secondary" data-testid="button-cta-contact">
              Planifier une démo personnalisée
            </Button>
          </Link>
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
