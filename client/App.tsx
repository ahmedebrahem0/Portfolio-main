import "./global.css";

import { createRoot } from "react-dom/client";
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import Index from "./pages/Index";
import NotFound from "./pages/NotFound";
import { ThemeProvider } from "./components/theme-provider";
import { LocaleProvider } from "./i18n";

function LocalizedNotFound() {
  const { pathname } = useLocation();
  return <LocaleProvider locale={pathname.startsWith("/ar/") ? "ar" : "en"}><NotFound /></LocaleProvider>;
}

const App = () => (
  <ThemeProvider
    attribute="class"
    defaultTheme="light"
    enableSystem
    disableTransitionOnChange
  >
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LocaleProvider locale="en"><Index /></LocaleProvider>} />
        <Route path="/en" element={<LocaleProvider locale="en"><Index /></LocaleProvider>} />
        <Route path="/ar" element={<LocaleProvider locale="ar"><Index /></LocaleProvider>} />
        {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
        <Route path="*" element={<LocalizedNotFound />} />
      </Routes>
    </BrowserRouter>
  </ThemeProvider>
);

createRoot(document.getElementById("root")!).render(<App />);
