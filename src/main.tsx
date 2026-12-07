import { StrictMode, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import { Catalog } from "./domain/Catalog";
import { AppContext } from "./state/AppContext";
import { TheaterController } from "./state/TheaterController";
import "./styles/tokens.css";
import "./styles/base.css";
import "./styles/hero.css";
import "./styles/reel.css";
import "./styles/theater.css";
import "./styles/player.css";
import "./styles/footer.css";

function Root() {
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    Catalog.load().then(setCatalog).catch(() => setError(true));
  }, []);

  const [theater, setTheater] = useState<TheaterController | null>(null);
  useEffect(() => {
    if (!catalog) return;
    const controller = new TheaterController(catalog);
    setTheater(controller);
    return () => controller.dispose();
  }, [catalog]);

  if (error) return <p className="boot mono">The reel could not be loaded. Refresh to try again.</p>;
  if (!catalog || !theater) return <p className="boot mono">Phosphene</p>;
  return (
    <AppContext.Provider value={{ catalog, theater }}>
      <App />
    </AppContext.Provider>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Root />
  </StrictMode>,
);
