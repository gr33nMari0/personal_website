import Navbar from "@/components/Navbar";
import Hero from "@/components/Hero";
import HexBackground from "@/components/HexBackground";
import {
  About, Now, Cssa, TechFest, Leadership, Credentials, Recognition, Skills, Conferences, Work,
} from "@/components/Sections";
import { Contact, Footer } from "@/components/Contact";

export default function Home() {
  return (
    <>
      <HexBackground />
      <div className="relative z-10">
        <header>
          <Navbar />
        </header>
        <main id="main">
          <Hero />
          <About />
          <Now />
          <Cssa />
          <TechFest />
          <Leadership />
          <Credentials />
          <Recognition />
          <Skills />
          <Conferences />
          <Work />
          <Contact />
        </main>
        <Footer />
      </div>
    </>
  );
}
