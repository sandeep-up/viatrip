import { SiteProvider } from "./context/SiteContext";
import { AuthProvider } from "./context/AuthContext";
import AppRoutes from "./routes/AppRoutes";

function App() {
  return (
    <SiteProvider>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </SiteProvider>
  );
}

export default App;
