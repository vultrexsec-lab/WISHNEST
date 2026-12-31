import { useEffect } from "react";
import { Switch, Route, useLocation, Redirect } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { Analytics } from "@/components/Analytics";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";

import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { PremiumEditorial } from "@/pages/PremiumEditorial";
import { ArticleDetailPage } from "@/pages/ArticleDetailPage";
import { DestinationsPage } from "@/pages/DestinationsPage";
import { BestOfPage } from "@/pages/BestOfPage";
import { IntelligencePage } from "@/pages/IntelligencePage";
import { IntelligenceReportPage } from "@/pages/IntelligenceReportPage";
import { ReviewDashboard } from "@/pages/ReviewDashboard";
import UseEnginePage from "@/pages/UseEnginePage";
import CrmPortalPage from "@/pages/CrmPortalPage";
import { ReviewsPage } from "@/pages/ReviewsPage";
import { ContributorsPage } from "@/pages/ContributorsPage";
import { ReimaginedPage } from "@/pages/ReimaginedPage";
import { ReimaginedProjectPage } from "@/pages/ReimaginedProjectPage";
import { LoginPage } from "@/pages/LoginPage";
import { ReimagingPage } from "@/pages/ReimagingPage";
import { SocialPage } from "@/pages/SocialPage";
import { GetReviewedPage } from "@/pages/GetReviewedPage";
import { InviteLandingPage } from "@/pages/InviteLandingPage";
import ProjectLeadPage from "@/pages/ProjectLeadPage";
import { AdvisoryLandingPage } from "@/pages/AdvisoryLandingPage";
import ArrowXDesignValuePage, { ArrowXDesignValuePrivacyPage } from "@/pages/ArrowXDesignValuePage";
import SataraSurveyPage from "@/pages/SataraSurveyPage";
import DesignPackagesPage from "@/pages/DesignPackagesPage";
import LandStrategyPage from "@/pages/LandStrategyPage";
import HillHomePage from "@/pages/HillHomePage";
import ArrowXLandFormPage from "@/pages/ArrowXLandFormPage";
import ArrowXSitePage from "@/pages/ArrowXSitePage";
import ArticleSlopingLand from "@/pages/ArticleSlopingLand";
import ArticleSteelRcc from "@/pages/ArticleSteelRcc";
import ArticleThreeAcres from "@/pages/ArticleThreeAcres";
import ProjectHimalayanHeights from "@/pages/ProjectHimalayanHeights";
import ProjectEvaya from "@/pages/ProjectEvaya";
import ProjectSatara from "@/pages/ProjectSatara";
import { RequestCallPage } from "@/pages/RequestCallPage";
import { SubmitProjectPage } from "@/pages/SubmitProjectPage";
import { EditorialStandardsPage } from "@/pages/EditorialStandardsPage";
import { MethodologyPage } from "@/pages/MethodologyPage";
import { CommercialDisclosurePage } from "@/pages/CommercialDisclosurePage";
import { PolicyPage } from "@/pages/PolicyPage";
import { SubmissionsAdminPage } from "@/pages/SubmissionsAdminPage";
import { OutreachPage } from "@/pages/OutreachPage";
import { ListeningPage } from "@/pages/ListeningPage";
import { SurveyPublicPage } from "@/pages/SurveyPublicPage";
import { DestinationEntityPage } from "@/pages/DestinationEntityPage";
import { BrandEntityPage } from "@/pages/BrandEntityPage";
import { MarketNetworkPage } from "@/pages/MarketNetworkPage";

/** Redirects to /login when not authenticated. */
function ProtectedDashboard() {
  const { isAdmin } = useAuth();
  if (!isAdmin) return <Redirect to="/login" />;
  return <ReviewDashboard />;
}



function ProtectedListening() {
  const { isAdmin } = useAuth();
  if (!isAdmin) return <Redirect to="/login" />;
  return <ListeningPage />;
}

function ProtectedCrm() {
  const { isAdmin } = useAuth();
  if (!isAdmin) return <Redirect to="/login" />;
  return <CrmPortalPage />;
}

function ProtectedUse() {
  const { isAdmin } = useAuth();
  if (!isAdmin) return <Redirect to="/login" />;
  return <UseEnginePage />;
}

function ProtectedOutreach() {
  const { isAdmin } = useAuth();
  if (!isAdmin) return <Redirect to="/login" />;
  return <OutreachPage />;
}


/** On every route change, jump to the top of the page. */
function ScrollToTop() {
  const [location] = useLocation();

  useEffect(() => {
    // Instant jump — avoids keeping footer scroll position on the new page
    window.scrollTo({ top: 0, left: 0, behavior: "auto" });
    // Some browsers keep scroll on documentElement
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
  }, [location]);

  return null;
}

function Router() {
  return (
    <>
      <ScrollToTop />
      <Switch>
        <Route path="/" component={PremiumEditorial} />
        <Route path="/article/seclude-ramgarh-willows" component={() => { window.location.replace("/reviews"); return null; }} />
        <Route path="/article/:id" component={ArticleDetailPage} />
        <Route path="/reviews" component={ReviewsPage} />
        <Route path="/destinations" component={DestinationsPage} />
        <Route path="/destination/:slug" component={DestinationEntityPage} />
        <Route path="/entity/:slug" component={BrandEntityPage} />
        <Route path="/market-network" component={MarketNetworkPage} />
        <Route path="/best-of" component={BestOfPage} />
        <Route path="/intelligence/:kind" component={IntelligenceReportPage} />
        <Route path="/intelligence" component={IntelligencePage} />
        <Route path="/contributors" component={ContributorsPage} />
        <Route path="/reimagined/:id" component={ReimaginedProjectPage} />
        <Route path="/reimagined" component={ReimaginedPage} />
        <Route path="/login" component={LoginPage} />
        <Route path="/dashboard" component={ProtectedDashboard} />
        <Route path="/reimaging" component={ReimagingPage} />
        <Route path="/social" component={SocialPage} />
        <Route path="/request-call" component={RequestCallPage} />
        <Route path="/editorial-standards" component={EditorialStandardsPage} />
        <Route path="/methodology" component={MethodologyPage} />
        <Route path="/abcde">{() => <Redirect to="/methodology" />}</Route>
        <Route path="/commercial-disclosure" component={CommercialDisclosurePage} />
        <Route path="/policy" component={PolicyPage} />
        <Route path="/privacy" component={PolicyPage} />
        <Route path="/invite" component={InviteLandingPage} />
        <Route path="/project" component={ProjectLeadPage} />
        <Route path="/discuss-your-project">{() => <Redirect to="/project" />}</Route>
        <Route path="/land-strategy" component={LandStrategyPage} />
        <Route path="/hill-home" component={HillHomePage} />
        <Route path="/unlock-land" component={ArrowXLandFormPage} />
        <Route path="/arrowx">{() => <Redirect to="/architecture" />}</Route>
        <Route path="/architecture" component={ArrowXSitePage} />
        <Route path="/architecture/economics-of-building-on-sloping-land" component={ArticleSlopingLand} />
        <Route path="/architecture/steel-versus-rcc-in-hill-construction" component={ArticleSteelRcc} />
        <Route path="/architecture/what-can-you-develop-on-three-acres" component={ArticleThreeAcres} />
        <Route path="/architecture/projects/himalayan-heights" component={ProjectHimalayanHeights} />
        <Route path="/architecture/projects/evaya" component={ProjectEvaya} />
        <Route path="/architecture/projects/satara" component={ProjectSatara} />
        <Route path="/satara-survey" component={SataraSurveyPage} />
        <Route path="/advisory/design-value/privacy" component={ArrowXDesignValuePrivacyPage} />
        <Route path="/advisory/design-packages" component={DesignPackagesPage} />
        <Route path="/advisory/land-strategy" component={LandStrategyPage} />
        <Route path="/advisory/design-value" component={ArrowXDesignValuePage} />
        <Route path="/advisory/:topic" component={AdvisoryLandingPage} />
        <Route path="/advisory">{() => <Redirect to="/advisory/land" />}</Route>
        <Route path="/get-reviewed" component={GetReviewedPage} />
        <Route path="/get-reviewed/submit" component={SubmitProjectPage} />
        <Route path="/submissions" component={SubmissionsAdminPage} />
        <Route path="/crm" component={ProtectedCrm} />
        <Route path="/crm/:module" component={ProtectedCrm} />
        <Route path="/use" component={ProtectedUse} />
        <Route path="/outreach" component={ProtectedOutreach} />
        <Route path="/listening" component={ProtectedListening} />
        <Route path="/survey/:id" component={SurveyPublicPage} />
        <Route component={NotFound} />
      </Switch>
    </>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <TooltipProvider>
          <Toaster />
          <Analytics />
          <Router />
        </TooltipProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
