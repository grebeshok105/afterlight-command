import { BrowserRouter, Route, Routes } from "react-router-dom";
import { ThemeProvider } from "@/components/theme-provider";
import { Shell } from "./components/Shell";
import { Toaster } from "./components/Toaster";
import { AllDialogs } from "./components/dialogs";
import Overview from "./screens/Overview";
import MapView from "./screens/MapView";
import Incidents from "./screens/Incidents";
import Crews from "./screens/Crews";
import Shelters from "./screens/Shelters";
import Logistics from "./screens/Logistics";
import Inbox from "./screens/Inbox";
import Analytics from "./screens/Analytics";
import Simulator from "./screens/Simulator";

export default function App() {
  return (
    <ThemeProvider defaultTheme="dark">
      <BrowserRouter>
        <Shell>
          <Routes>
            <Route path="/" element={<Overview />} />
            <Route path="/map" element={<MapView />} />
            <Route path="/incidents" element={<Incidents />} />
            <Route path="/crews" element={<Crews />} />
            <Route path="/shelters" element={<Shelters />} />
            <Route path="/logistics" element={<Logistics />} />
            <Route path="/inbox" element={<Inbox />} />
            <Route path="/analytics" element={<Analytics />} />
            <Route path="/simulator" element={<Simulator />} />
          </Routes>
        </Shell>
        <Toaster />
        <AllDialogs />
      </BrowserRouter>
    </ThemeProvider>
  );
}
