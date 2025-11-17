import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { 
  BookOpen, 
  Video, 
  FileText,
  MessageCircle,
  ExternalLink,
  Play
} from "lucide-react";
import { Link } from "wouter";
import { SiLinkedin, SiX, SiYoutube, SiFacebook } from "react-icons/si";
import dynamisLogo from "@assets/DYNAMIS_1763384295943.png";

export default function Ressources() {
  const guides = [
    {
      title: "Guide de démarrage rapide",
      description: "Configurez votre premier agent vocal en moins de 30 minutes avec notre guide pas à pas.",
      duration: "15 min de lecture",
      type: "Guide"
    },
    {
      title: "Créer des scénarios de conversation",
      description: "Apprenez à concevoir des flux de conversation naturels et efficaces pour vos agents.",
      duration: "20 min de lecture",
      type: "Tutoriel"
    },
    {
      title: "Intégrations avec vos outils",
      description: "Connectez Dynamis à votre calendrier, CRM et autres applications métier.",
      duration: "10 min de lecture",
      type: "Guide"
    },
    {
      title: "Optimiser les performances",
      description: "Conseils et bonnes pratiques pour maximiser l'efficacité de vos agents vocaux.",
      duration: "25 min de lecture",
      type: "Guide avancé"
    }
  ];

  const videos = [
    {
      title: "Découverte de Dynamis en 5 minutes",
      description: "Présentation complète de la plateforme et de ses fonctionnalités principales.",
      duration: "5 min"
    },
    {
      title: "Configuration d'un agent de prise de rendez-vous",
      description: "Tutoriel complet pour créer un agent qui gère vos réservations automatiquement.",
      duration: "12 min"
    },
    {
      title: "Analyse des conversations et amélioration continue",
      description: "Comment utiliser les analytics pour optimiser vos agents au fil du temps.",
      duration: "8 min"
    }
  ];

  const blogPosts = [
    {
      title: "5 façons dont l'IA vocale transforme le service client",
      excerpt: "Découvrez comment les entreprises leaders utilisent l'IA vocale pour révolutionner leur relation client.",
      date: "15 Nov 2024",
      readTime: "5 min"
    },
    {
      title: "Comment choisir la voix parfaite pour votre agent IA",
      excerpt: "Guide complet pour sélectionner la voix qui représentera le mieux votre marque.",
      date: "10 Nov 2024",
      readTime: "7 min"
    },
    {
      title: "ROI : Calculer le retour sur investissement d'un agent vocal",
      excerpt: "Méthode simple pour estimer les économies et gains de productivité avec Dynamis.",
      date: "5 Nov 2024",
      readTime: "6 min"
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
              <Link href="/secteurs" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors cursor-pointer" data-testid="nav-secteurs">
                Secteurs
              </Link>
              <Link href="/pricing" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors cursor-pointer" data-testid="nav-pricing">
                Tarification
              </Link>
              <Link href="/ressources" className="text-sm font-medium text-foreground transition-colors cursor-pointer" data-testid="nav-ressources">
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
              Tout pour maîtriser
              <span className="block text-primary mt-2">Dynamis</span>
            </h1>
            <p className="text-lg sm:text-xl text-muted-foreground mb-8 max-w-2xl mx-auto">
              Guides, tutoriels vidéo, articles et ressources pour tirer le meilleur parti de votre plateforme d'agents vocaux IA
            </p>
          </div>
        </div>
      </section>

      {/* Guides d'utilisation */}
      <section className="py-20 bg-muted/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between mb-12">
            <div>
              <h2 className="text-3xl font-bold mb-2">Guides d'utilisation</h2>
              <p className="text-muted-foreground">Apprenez à utiliser Dynamis étape par étape</p>
            </div>
            <BookOpen className="h-12 w-12 text-primary" />
          </div>
          
          <div className="grid md:grid-cols-2 gap-6">
            {guides.map((guide, index) => (
              <Card key={index} className="hover-elevate cursor-pointer" data-testid={`guide-card-${index}`}>
                <CardContent className="p-6">
                  <div className="flex items-start justify-between mb-4">
                    <span className="text-xs font-semibold bg-primary/10 text-primary px-3 py-1 rounded-full">
                      {guide.type}
                    </span>
                    <ExternalLink className="h-4 w-4 text-muted-foreground" />
                  </div>
                  <h3 className="text-xl font-semibold mb-2">{guide.title}</h3>
                  <p className="text-muted-foreground mb-4">{guide.description}</p>
                  <p className="text-sm text-muted-foreground">{guide.duration}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Tutoriels vidéo */}
      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between mb-12">
            <div>
              <h2 className="text-3xl font-bold mb-2">Tutoriels vidéo</h2>
              <p className="text-muted-foreground">Suivez nos guides vidéo pas à pas</p>
            </div>
            <Video className="h-12 w-12 text-primary" />
          </div>
          
          <div className="grid md:grid-cols-3 gap-6">
            {videos.map((video, index) => (
              <Card key={index} className="hover-elevate cursor-pointer group" data-testid={`video-card-${index}`}>
                <CardContent className="p-0">
                  <div className="aspect-video bg-muted relative rounded-t-lg overflow-hidden">
                    <div className="absolute inset-0 flex items-center justify-center bg-black/10 group-hover:bg-black/20 transition-colors">
                      <div className="h-16 w-16 rounded-full bg-primary/90 flex items-center justify-center group-hover:scale-110 transition-transform">
                        <Play className="h-8 w-8 text-primary-foreground ml-1" fill="currentColor" />
                      </div>
                    </div>
                  </div>
                  <div className="p-6">
                    <h3 className="text-lg font-semibold mb-2">{video.title}</h3>
                    <p className="text-sm text-muted-foreground mb-3">{video.description}</p>
                    <p className="text-xs text-muted-foreground">{video.duration}</p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Blog */}
      <section className="py-20 bg-muted/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between mb-12">
            <div>
              <h2 className="text-3xl font-bold mb-2">Blog</h2>
              <p className="text-muted-foreground">Actualités, conseils et tendances de l'IA vocale</p>
            </div>
            <FileText className="h-12 w-12 text-primary" />
          </div>
          
          <div className="grid md:grid-cols-3 gap-6">
            {blogPosts.map((post, index) => (
              <Card key={index} className="hover-elevate cursor-pointer" data-testid={`blog-card-${index}`}>
                <CardContent className="p-6">
                  <div className="flex items-center gap-3 mb-4 text-sm text-muted-foreground">
                    <span>{post.date}</span>
                    <span>•</span>
                    <span>{post.readTime}</span>
                  </div>
                  <h3 className="text-xl font-semibold mb-3">{post.title}</h3>
                  <p className="text-muted-foreground">{post.excerpt}</p>
                </CardContent>
              </Card>
            ))}
          </div>
          
          <div className="text-center mt-12">
            <Button variant="outline" data-testid="button-all-articles">
              Voir tous les articles
            </Button>
          </div>
        </div>
      </section>

      {/* Réseaux sociaux */}
      <section className="py-20">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="flex items-center justify-center mb-6">
            <MessageCircle className="h-12 w-12 text-primary" />
          </div>
          <h2 className="text-3xl font-bold mb-4">Suivez-nous</h2>
          <p className="text-lg text-muted-foreground mb-8">
            Restez informé des dernières nouveautés et astuces
          </p>
          <div className="flex items-center justify-center gap-4">
            <Button variant="outline" size="icon" className="h-12 w-12" data-testid="button-linkedin">
              <SiLinkedin className="h-5 w-5" />
            </Button>
            <Button variant="outline" size="icon" className="h-12 w-12" data-testid="button-x">
              <SiX className="h-5 w-5" />
            </Button>
            <Button variant="outline" size="icon" className="h-12 w-12" data-testid="button-youtube">
              <SiYoutube className="h-5 w-5" />
            </Button>
            <Button variant="outline" size="icon" className="h-12 w-12" data-testid="button-facebook">
              <SiFacebook className="h-5 w-5" />
            </Button>
          </div>
        </div>
      </section>

      {/* CTA Final */}
      <section className="py-20 bg-primary text-primary-foreground">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl sm:text-4xl font-bold mb-4">
            Besoin d'aide ?
          </h2>
          <p className="text-lg mb-8 opacity-90">
            Notre équipe est là pour répondre à toutes vos questions
          </p>
          <Link href="/contact">
            <Button size="lg" variant="secondary" data-testid="button-cta-contact">
              Nous contacter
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
