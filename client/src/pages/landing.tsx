import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { 
  Check, 
  Phone, 
  Calendar, 
  Users, 
  Sparkles,
  ChevronDown,
  ChevronUp,
  MessageSquare,
  Clock,
  Shield
} from "lucide-react";
import { useState } from "react";
import { Link } from "wouter";
import dynamisLogo from "@assets/DYNAMIS_1763384295943.png";
import dynamisIcon from "@assets/generated_images/Dynamis_professional_logo_design_2f1b6d93.png";

export default function Landing() {
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const [email, setEmail] = useState("");

  const toggleFaq = (index: number) => {
    setOpenFaq(openFaq === index ? null : index);
  };

  const faqs = [
    {
      question: "Comment fonctionne concrètement un agent vocal Dynamis ?",
      answer: "Votre agent vocal répond automatiquement à vos appels 24/7. Il comprend les demandes de vos clients grâce à l'IA, peut prendre des rendez-vous, qualifier des leads, et transférer les appels importants. Tout est configurable via notre interface visuelle sans code."
    },
    {
      question: "Est-ce que l'agent parle de manière naturelle ?",
      answer: "Oui ! Nous utilisons les technologies vocales les plus avancées (ElevenLabs, OpenAI, Google) pour une voix ultra-réaliste. Vos clients ne font pas la différence avec un humain."
    },
    {
      question: "Combien de temps faut-il pour mettre en place l'agent vocal ?",
      answer: "Moins de 48H ! Notre équipe configure et entraîne votre agent vocal, puis le connecte à vos outils (calendrier, CRM). Vous n'avez rien à faire."
    },
    {
      question: "Est-ce compatible avec mon système de prise de rendez-vous actuel ?",
      answer: "Oui. Nous nous intégrons avec Google Calendar, Notion, les principaux CRMs et plus de 100 applications. Si vous utilisez un outil spécifique, nous pouvons créer une intégration personnalisée."
    },
    {
      question: "Et si l'IA fait une erreur ou ne comprend pas une question ?",
      answer: "Votre agent peut transférer automatiquement l'appel vers vous ou votre équipe si la demande est trop complexe. Nous analysons aussi chaque conversation pour améliorer les réponses en continu."
    },
    {
      question: "Y a-t-il un engagement ou une période d'essai ?",
      answer: "Nous offrons une démo gratuite de 15 minutes pour évaluer nos services. Nos plans sont sans engagement avec possibilité de résiliation à tout moment."
    }
  ];

  const testimonials = [
    {
      quote: "L'agent vocal installé par Dynamis m'a libéré un temps fou. Je ne décroche plus sans arrêt pendant les coupes, mes clients peuvent réserver quand ils veulent.",
      author: "KARIM.B",
      role: "Propriétaire / Barber District"
    },
    {
      quote: "Depuis que Dynamis gère mes appels, tout est fluide. Les clientes adorent pouvoir prendre rendez-vous même le soir, et moi je me concentre sur mon travail.",
      author: "Léa.M",
      role: "Gérante / Studio Élégance"
    },
    {
      quote: "Avant, je devais couper mes massages pour répondre au téléphone. Maintenant, tout est automatisé et mes clients peuvent réserver sans attendre.",
      author: "Théo.D",
      role: "Propriétaire / Espace Détente"
    }
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-border bg-background/95 backdrop-blur">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Logo */}
            <Link href="/">
              <img 
                src={dynamisLogo} 
                alt="Dynamis" 
                className="h-8 cursor-pointer"
                data-testid="logo-dynamis"
              />
            </Link>
            
            {/* Navigation centrale */}
            <nav className="hidden md:flex items-center gap-8">
              <Link href="/services" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors cursor-pointer" data-testid="nav-services">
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
            
            {/* Boutons CTA */}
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

      {/* Hero Section */}
      <section className="py-20 lg:py-32">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-4xl mx-auto">
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight mb-6">
              Laissez votre agent IA gérer
              <span className="block text-primary mt-2">vos appels et vos rendez-vous</span>
            </h1>
            <p className="text-lg sm:text-xl text-muted-foreground mb-8 max-w-2xl mx-auto">
              Gagnez du temps, améliorez l'expérience client et ne manquez plus aucun appel
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link href="/signup">
                <Button size="lg" data-testid="button-get-started">
                  Planifier une démo
                </Button>
              </Link>
              <Link href="/pricing">
                <Button size="lg" variant="outline" data-testid="button-view-pricing">
                  Voir les tarifs
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Roadmap Section */}
      <section className="py-20 bg-muted/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold mb-4">
              La Roadmap <span className="text-primary">Dynamis</span>
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* Step 1 */}
            <Card className="hover-elevate transition-all">
              <CardContent className="p-8">
                <div className="text-5xl font-bold text-primary mb-4">01</div>
                <h3 className="text-2xl font-bold mb-4">Découverte</h3>
                <p className="text-muted-foreground mb-4">
                  On échange sur vos besoins, votre activité et vos objectifs pour définir la meilleure stratégie d'automatisation.
                </p>
                <div className="pt-4 border-t border-border">
                  <p className="text-sm text-muted-foreground">
                    Durée: 15 minutes - 100% gratuite
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Step 2 */}
            <Card className="hover-elevate transition-all">
              <CardContent className="p-8">
                <div className="text-5xl font-bold text-primary mb-4">02</div>
                <h3 className="text-2xl font-bold mb-4">Installation</h3>
                <p className="text-muted-foreground mb-4">
                  Notre équipe configure, entraîne et connecte votre agent vocal à vos outils de réservation ou CRM.
                </p>
                <div className="pt-4 border-t border-border">
                  <p className="text-sm text-muted-foreground">
                    Livraison en moins de 48H
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Step 3 */}
            <Card className="hover-elevate transition-all">
              <CardContent className="p-8">
                <div className="text-5xl font-bold text-primary mb-4">03</div>
                <h3 className="text-2xl font-bold mb-4">Suivi</h3>
                <p className="text-muted-foreground mb-4">
                  Nous analysons les performances et ajustons les scénarios pour améliorer vos conversations chaque semaine.
                </p>
                <div className="pt-4 border-t border-border">
                  <p className="text-sm text-muted-foreground">
                    Accompagnement inclus en continu
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {[
              {
                icon: Phone,
                title: "Réception d'appels 24/7",
                description: "Votre agent répond à tous vos appels, même la nuit et le weekend. Plus aucun appel manqué."
              },
              {
                icon: Calendar,
                title: "Prise de rendez-vous automatique",
                description: "L'agent consulte votre agenda et confirme les créneaux disponibles en temps réel."
              },
              {
                icon: MessageSquare,
                title: "Conversations naturelles",
                description: "Grâce à l'IA avancée, vos clients ne font pas la différence avec un humain."
              },
              {
                icon: Users,
                title: "Qualification de leads",
                description: "L'agent collecte les informations importantes et les envoie directement dans votre CRM."
              },
              {
                icon: Clock,
                title: "Gain de temps immense",
                description: "Libérez-vous des tâches répétitives et concentrez-vous sur votre cœur de métier."
              },
              {
                icon: Shield,
                title: "Sécurité & confidentialité",
                description: "Vos données et celles de vos clients sont protégées et conformes RGPD."
              }
            ].map((feature, index) => (
              <Card key={index} className="hover-elevate transition-all">
                <CardContent className="p-6">
                  <div className="flex items-center justify-center w-12 h-12 rounded-lg bg-primary/10 mb-4">
                    <feature.icon className="w-6 h-6 text-primary" />
                  </div>
                  <h3 className="text-lg font-semibold mb-2">{feature.title}</h3>
                  <p className="text-sm text-muted-foreground">{feature.description}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="py-20 bg-muted/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-center mb-12">
            Ils nous ont fait confiance
          </h2>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {testimonials.map((testimonial, index) => (
              <Card key={index} className="hover-elevate transition-all">
                <CardContent className="p-6">
                  <div className="mb-4">
                    <svg className="w-8 h-8 text-primary" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M14.017 21v-7.391c0-5.704 3.731-9.57 8.983-10.609l.995 2.151c-2.432.917-3.995 3.638-3.995 5.849h4v10h-9.983zm-14.017 0v-7.391c0-5.704 3.748-9.57 9-10.609l.996 2.151c-2.433.917-3.996 3.638-3.996 5.849h3.983v10h-9.983z"/>
                    </svg>
                  </div>
                  <p className="text-muted-foreground mb-6 italic">{testimonial.quote}</p>
                  <div>
                    <p className="font-semibold">{testimonial.author}</p>
                    <p className="text-sm text-muted-foreground">{testimonial.role}</p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="py-20">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-center mb-12">
            Questions courantes
          </h2>

          <div className="space-y-4">
            {faqs.map((faq, index) => (
              <Card 
                key={index}
                className="hover-elevate transition-all cursor-pointer"
                onClick={() => toggleFaq(index)}
                data-testid={`faq-${index}`}
              >
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-semibold pr-4">{faq.question}</h3>
                    {openFaq === index ? (
                      <ChevronUp className="w-5 h-5 text-primary flex-shrink-0" />
                    ) : (
                      <ChevronDown className="w-5 h-5 text-muted-foreground flex-shrink-0" />
                    )}
                  </div>
                  {openFaq === index && (
                    <p className="mt-4 text-muted-foreground">
                      {faq.answer}
                    </p>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Newsletter Section */}
      <section className="py-20 bg-primary/5">
        <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <Sparkles className="w-12 h-12 text-primary mx-auto mb-4" />
          <h2 className="text-3xl font-bold mb-4">
            Restez informé des nouveautés
          </h2>
          <p className="text-muted-foreground mb-8">
            Recevez nos dernières actualités et conseils pour optimiser votre accueil téléphonique
          </p>
          <div className="flex flex-col sm:flex-row gap-4 max-w-md mx-auto">
            <Input
              type="email"
              placeholder="Votre adresse email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="flex-1"
              data-testid="input-newsletter-email"
            />
            <Button data-testid="button-newsletter-subscribe">
              S'abonner
            </Button>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <Card className="bg-primary text-primary-foreground">
            <CardContent className="p-12 text-center">
              <h2 className="text-3xl font-bold mb-4">
                Prêt à transformer votre accueil téléphonique ?
              </h2>
              <p className="text-primary-foreground/80 mb-8 text-lg">
                Rejoignez les entreprises qui automatisent leurs appels avec Dynamis
              </p>
              <Link href="/signup">
                <Button 
                  size="lg" 
                  variant="secondary"
                  data-testid="button-cta-signup"
                >
                  Planifier ma démo gratuite
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border bg-muted/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div>
              <img 
                src={dynamisLogo} 
                alt="Dynamis" 
                className="h-8 mb-4"
              />
              <p className="text-sm text-muted-foreground">
                La plateforme d'agents vocaux IA pour professionnels
              </p>
            </div>
            
            <div>
              <h3 className="font-semibold mb-4">Company</h3>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li><Link href="/pricing">Tarifs</Link></li>
                <li><Link href="/docs">Documentation</Link></li>
                <li><Link href="/blog">Blog</Link></li>
              </ul>
            </div>

            <div>
              <h3 className="font-semibold mb-4">Ressources</h3>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li><a href="#">Guides</a></li>
                <li><a href="#">Tutoriels</a></li>
                <li><a href="#">Support</a></li>
              </ul>
            </div>

            <div>
              <h3 className="font-semibold mb-4">Légal</h3>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li><a href="#">CGV</a></li>
                <li><a href="#">Politique de confidentialité</a></li>
                <li><a href="#">Mentions légales</a></li>
              </ul>
            </div>
          </div>

          <div className="mt-12 pt-8 border-t border-border text-center text-sm text-muted-foreground">
            <p>© 2025 Dynamis. Tous droits réservés.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
