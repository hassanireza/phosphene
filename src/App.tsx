import { Footer } from "./components/Footer";
import { Header } from "./components/Header";
import { Hero } from "./components/Hero";
import { Manifesto } from "./components/Manifesto";
import { Marquee } from "./components/Marquee";
import { Reel } from "./components/Reel";
import { Theater } from "./components/theater/Theater";

/** One page: hero, marquee, manifesto, the reel, colophon. The theater floats above it. */
export function App() {
  return (
    <>
      <div id="app">
        <Header />
        <main>
          <Hero />
          <Marquee />
          <Manifesto />
          <Reel />
        </main>
        <Footer />
      </div>
      <Theater />
    </>
  );
}
