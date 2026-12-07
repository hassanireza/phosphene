import { createContext, useContext } from "react";
import type { Catalog } from "../domain/Catalog";
import type { TheaterController } from "./TheaterController";

export interface AppServices {
  catalog: Catalog;
  theater: TheaterController;
}

export const AppContext = createContext<AppServices | null>(null);

export function useApp(): AppServices {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppContext");
  return ctx;
}
