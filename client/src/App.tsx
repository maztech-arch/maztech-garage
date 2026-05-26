import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import Dashboard from "./pages/Dashboard";
import Customers from "./pages/Customers";
import Vehicles from "./pages/Vehicles";
import Jobs from "./pages/Jobs";
import Appointments from "./pages/Appointments";
import Parts from "./pages/Parts";
import Invoices from "./pages/Invoices";
import Expenses from "./pages/Expenses";
import Reports from "./pages/Reports";
import AuditLog from "@/pages/AuditLog";
import JobDetail from "@/pages/JobDetail";
import Settings from "./pages/Settings";
import MaztechLayout from "./components/MaztechLayout";

function Router() {
  return (
    <MaztechLayout>
      <Switch>
        <Route path={"/"} component={Dashboard} />
        <Route path={"/customers"} component={Customers} />
        <Route path={"/vehicles"} component={Vehicles} />
        <Route path="/jobs" component={Jobs} />
        <Route path="/jobs/:id" component={JobDetail} />
        <Route path={"/appointments"} component={Appointments} />
        <Route path={"/parts"} component={Parts} />
        <Route path={"/invoices"} component={Invoices} />
        <Route path={"/expenses"} component={Expenses} />
        <Route path={"/reports"} component={Reports} />
        <Route path={"/audit-log"} component={AuditLog} />
        <Route path={"/settings"} component={Settings} />
        <Route path={"/404"} component={NotFound} />
        {/* Final fallback route */}
        <Route component={NotFound} />
      </Switch>
    </MaztechLayout>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="light">
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
