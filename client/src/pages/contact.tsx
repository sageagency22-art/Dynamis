import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { 
  Mail,
  MapPin,
  Clock,
  Phone
} from "lucide-react";
import { Link } from "wouter";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import dynamisLogo from "@assets/DYNAMIS_1763384295943.png";

export default function Contact() {
  const { toast } = useToast();
  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    phone: "",
    companySize: "",
    useCase: "",
    hearAbout: "",
    message: ""
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // TODO: Implémenter l'envoi du formulaire et la création de rendez-vous
    toast({
      title: "Demande envoyée !",
      description: "Nous vous recontacterons sous 24h pour planifier votre démo.",
    });
    
    // Reset form
    setFormData({
      fullName: "",
      email: "",
      phone: "",
      companySize: "",
      useCase: "",
      hearAbout: "",
      message: ""
    });
  };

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
      <section className="py-16 lg:py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto">
            <h1 className="text-4xl sm:text-5xl font-bold tracking-tight mb-4">
              Contactez-nous
            </h1>
            <p className="text-lg text-muted-foreground">
              Notre équipe est là pour répondre à toutes vos questions et vous accompagner dans votre projet
            </p>
          </div>
        </div>
      </section>

      {/* Contact Form & Info */}
      <section className="pb-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-5 gap-12">
            {/* Formulaire */}
            <div className="lg:col-span-3">
              <Card>
                <CardContent className="p-8">
                  <h2 className="text-2xl font-bold mb-6">Planifier une démo</h2>
                  <form onSubmit={handleSubmit} className="space-y-6">
                    <div>
                      <label htmlFor="fullName" className="block text-sm font-medium mb-2">
                        Nom complet
                      </label>
                      <Input
                        id="fullName"
                        value={formData.fullName}
                        onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                        placeholder="Votre nom complet"
                        required
                        data-testid="input-fullname"
                      />
                    </div>

                    <div>
                      <label htmlFor="email" className="block text-sm font-medium mb-2">
                        Votre email
                      </label>
                      <Input
                        id="email"
                        type="email"
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        placeholder="votre@email.com"
                        required
                        data-testid="input-email"
                      />
                    </div>

                    <div>
                      <label htmlFor="phone" className="block text-sm font-medium mb-2">
                        Numéro de téléphone
                      </label>
                      <Input
                        id="phone"
                        type="tel"
                        value={formData.phone}
                        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                        placeholder="+33 1 23 45 67 89"
                        required
                        data-testid="input-phone"
                      />
                    </div>

                    <div>
                      <label htmlFor="companySize" className="block text-sm font-medium mb-2">
                        Combien d'employés travaille dans votre entreprise ?
                      </label>
                      <Select 
                        value={formData.companySize}
                        onValueChange={(value) => setFormData({ ...formData, companySize: value })}
                      >
                        <SelectTrigger data-testid="select-company-size">
                          <SelectValue placeholder="Sélectionnez une option" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="1-10">1-10 employés</SelectItem>
                          <SelectItem value="11-50">11-50 employés</SelectItem>
                          <SelectItem value="51-200">51-200 employés</SelectItem>
                          <SelectItem value="201-500">201-500 employés</SelectItem>
                          <SelectItem value="500+">500+ employés</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <label htmlFor="useCase" className="block text-sm font-medium mb-2">
                        Quel est votre cas d'usage ?
                      </label>
                      <Select 
                        value={formData.useCase}
                        onValueChange={(value) => setFormData({ ...formData, useCase: value })}
                      >
                        <SelectTrigger data-testid="select-use-case">
                          <SelectValue placeholder="Sélectionnez une option" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="appointments">Prise de rendez-vous</SelectItem>
                          <SelectItem value="leads">Qualification de leads</SelectItem>
                          <SelectItem value="support">Support client</SelectItem>
                          <SelectItem value="sales">Ventes / Prospection</SelectItem>
                          <SelectItem value="other">Autre</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <label htmlFor="hearAbout" className="block text-sm font-medium mb-2">
                        Comment avez-vous entendu parler de nous ?
                      </label>
                      <Select 
                        value={formData.hearAbout}
                        onValueChange={(value) => setFormData({ ...formData, hearAbout: value })}
                      >
                        <SelectTrigger data-testid="select-hear-about">
                          <SelectValue placeholder="Sélectionnez une option" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="search">Recherche Google</SelectItem>
                          <SelectItem value="social">Réseaux sociaux</SelectItem>
                          <SelectItem value="referral">Recommandation</SelectItem>
                          <SelectItem value="ads">Publicité</SelectItem>
                          <SelectItem value="other">Autre</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <label htmlFor="message" className="block text-sm font-medium mb-2">
                        Message additionnel
                      </label>
                      <Textarea
                        id="message"
                        value={formData.message}
                        onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                        placeholder="Décrivez votre projet..."
                        rows={5}
                        data-testid="textarea-message"
                      />
                    </div>

                    <Button type="submit" size="lg" className="w-full" data-testid="button-submit">
                      Envoyer ma demande
                    </Button>
                  </form>
                </CardContent>
              </Card>
            </div>

            {/* Informations de contact */}
            <div className="lg:col-span-2 space-y-6">
              <Card className="bg-muted/50">
                <CardContent className="p-8">
                  <h3 className="text-xl font-bold mb-6">Informations de contact</h3>
                  
                  <div className="space-y-6">
                    <div className="flex items-start gap-4">
                      <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                        <Mail className="h-5 w-5 text-primary" />
                      </div>
                      <div>
                        <p className="font-medium mb-1">Email</p>
                        <a href="mailto:contact@dynamis.ai" className="text-muted-foreground hover:text-foreground transition-colors">
                          contact@dynamis.ai
                        </a>
                      </div>
                    </div>

                    <div className="flex items-start gap-4">
                      <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                        <Phone className="h-5 w-5 text-primary" />
                      </div>
                      <div>
                        <p className="font-medium mb-1">Téléphone</p>
                        <a href="tel:+33123456789" className="text-muted-foreground hover:text-foreground transition-colors">
                          +33 1 23 45 67 89
                        </a>
                      </div>
                    </div>

                    <div className="flex items-start gap-4">
                      <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                        <MapPin className="h-5 w-5 text-primary" />
                      </div>
                      <div>
                        <p className="font-medium mb-1">Adresse</p>
                        <p className="text-muted-foreground">
                          Paris, France
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-4">
                      <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                        <Clock className="h-5 w-5 text-primary" />
                      </div>
                      <div>
                        <p className="font-medium mb-1">Horaires</p>
                        <p className="text-muted-foreground">
                          Lundi - Vendredi<br />
                          9h00 - 18h00
                        </p>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-primary text-primary-foreground">
                <CardContent className="p-8">
                  <h3 className="text-xl font-bold mb-4">
                    Construisez des agents IA pour répondre à chaque appel
                  </h3>
                  <p className="mb-6 opacity-90">
                    Prêt à voir ce que Dynamis peut faire pour votre équipe ? Parlons-en !
                  </p>
                  <Link href="/pricing">
                    <Button variant="secondary" className="w-full" data-testid="button-pricing-cta">
                      Découvrir les tarifs
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            </div>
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
