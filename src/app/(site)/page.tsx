import { Atelier } from "@/components/sections/Atelier";
import { ClientLogos } from "@/components/sections/Clients";
import { ContactCTA } from "@/components/sections/ContactCTA";
import { Hero } from "@/components/sections/Hero";
import { Location } from "@/components/sections/Location";
import { Process } from "@/components/realisations/Process";
import { ServiceCards } from "@/components/sections/ServiceCards";
import { Testimonials } from "@/components/sections/Testimonials";
import { WhyUs } from "@/components/sections/WhyUs";

export default function HomePage() {
  return (
    <>
      <Hero />
      <ClientLogos />
      <ServiceCards />
      <Atelier />
      <WhyUs />
      <Process />
      <Testimonials />
      <ContactCTA />
      <Location />
    </>
  );
}
