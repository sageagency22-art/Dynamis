import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { SidebarProvider } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import { useAuth } from "@/hooks/useAuth";

// Pages
import Landing from "@/pages/landing";
import Services from "@/pages/services";
import Secteurs from "@/pages/secteurs";
import Ressources from "@/pages/ressources";
import Contact from "@/pages/contact";
import Pricing from "@/pages/pricing";
import Login from "@/pages/login";
import Signup from "@/pages/signup";
import Dashboard from "@/pages/dashboard";
import Agents from "@/pages/agents";
import AgentBuilder from "@/pages/agent-builder";
import Numbers from "@/pages/numbers";
import Integrations from "@/pages/integrations";
import IntegrationsCallback from "@/pages/integrations-callback";
import DataCenterPage from "@/pages/data-center";
import Account from "@/pages/account";
import Balance from "@/pages/balance";
import NotFound from "@/pages/not-found";

function AuthenticatedApp() {
  const { isAuthenticated, isLoading } = useAuth();

  const style = {
    "--sidebar-width": "15rem",
    "--sidebar-width-icon": "4rem",
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <>
      {!isAuthenticated ? (
        <Switch>
          <Route path="/" component={Landing} />
          <Route path="/services" component={Services} />
          <Route path="/secteurs" component={Secteurs} />
          <Route path="/ressources" component={Ressources} />
          <Route path="/contact" component={Contact} />
          <Route path="/pricing" component={Pricing} />
          <Route path="/login" component={Login} />
          <Route path="/signup" component={Signup} />
          <Route component={NotFound} />
        </Switch>
      ) : (
        <SidebarProvider style={style as React.CSSProperties}>
          <div className="flex h-screen w-full">
            <AppSidebar />
            <main className="flex-1 overflow-auto">
              <Switch>
                <Route path="/" component={Dashboard} />
                <Route path="/agents" component={Agents} />
                <Route path="/agents/:id" component={AgentBuilder} />
                <Route path="/numbers" component={Numbers} />
                <Route path="/integrations" component={Integrations} />
                <Route path="/integrations/callback" component={IntegrationsCallback} />
                <Route path="/data-center" component={DataCenterPage} />
                <Route path="/account" component={Account} />
                <Route path="/balance" component={Balance} />
                <Route component={NotFound} />
              </Switch>
            </main>
          </div>
        </SidebarProvider>
      )}
    </>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <AuthenticatedApp />
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
