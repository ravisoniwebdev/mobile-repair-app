import BookingForm from "@/components/BookingForm";
import PhoneStory from "@/components/PhoneStory";
import ThemeToggle from "@/components/ThemeToggle";
import { Devices, PromiseText, Reveal, Steps } from "@/components/ScrollSections";
import { brand } from "@/lib/brand";

const faqs = [
  ["Do I pay in advance?", "No. You test the device first, then pay."],
  ["When does the repair start?", "Only after the technician checks the device and you agree."],
  ["How long does it take?", "Common phone repairs take 15 to 60 minutes. MacBooks usually take 24 to 72 hours."],
];

const pad = "px-6 md:px-[6vw]";
const heading = "font-display text-5xl font-semibold leading-[1.02] tracking-[-0.03em] md:text-7xl";
const button = "rounded-full bg-brand font-semibold text-black";

export default function Home() {
  return (
    <main>
      <header className="fixed inset-x-0 top-0 z-50 bg-page text-fg">
        <nav className={`${pad} flex h-15 items-center justify-between`}>
          <a href="#" className="font-display text-xl font-semibold">{brand.name}</a>
          <div className="flex items-center gap-3 text-sm sm:gap-6">
            <a href="#services" className="hidden sm:block">Services</a>
            <a href="#faq" className="hidden sm:block">Questions</a>
            <a href={`tel:+91${brand.phone}`} className="whitespace-nowrap py-2 max-[339px]:hidden">Call us</a>
            <ThemeToggle />
            <a href="#book" className={`${button} whitespace-nowrap px-4 py-2`}>Book<span className="max-sm:hidden"> a repair</span></a>
          </div>
        </nav>
      </header>

      <PhoneStory />
      <PromiseText />
      <Devices />
      <Steps />

      <section className={`${pad} bg-page pb-36 pt-20 text-fg`}>
        <Reveal>
          <p className="font-display text-[17vw] font-semibold leading-none tracking-[-0.04em]">1,00,000+</p>
          <p className="mt-5 text-xl text-muted md:text-2xl">
            customers served since 2015, across 15 Indian cities
          </p>
        </Reveal>
        <Reveal className="mt-24 grid gap-12 md:grid-cols-2">
          <div>
            <p className="font-display text-5xl font-semibold tracking-[-0.03em]">15 to 60 min</p>
            <p className="mt-3 text-muted">Common phone repairs</p>
          </div>
          <div>
            <p className="font-display text-5xl font-semibold tracking-[-0.03em]">24 to 72 hours</p>
            <p className="mt-3 text-muted">Most MacBook repairs</p>
          </div>
        </Reveal>
      </section>

      <section id="book" className={`${pad} scroll-mt-14 bg-panel py-32`}>
        <div className="grid gap-16 md:grid-cols-2">
          <Reveal>
            <h2 className={heading}>Tell us what broke</h2>
            <p className="mt-6 text-lg text-muted">Your details open as a ready WhatsApp message.</p>
            <address className="mt-12 grid gap-6 not-italic">
              <p>
                <strong className="block font-semibold">Call</strong>
                <a href={`tel:+91${brand.phone}`} className="underline">{brand.phone}</a>, {brand.hours}
              </p>
              <p>
                <strong className="block font-semibold">Ghaziabad</strong>
                2nd Floor, Mahagun Metro Mall, Vaishali, Sector 3, 201019
              </p>
              <p>
                <strong className="block font-semibold">Delhi</strong>
                5/50, First Floor, Block 5, WEA, Karol Bagh, 110005
              </p>
            </address>
          </Reveal>
          <BookingForm />
        </div>
      </section>

      <section id="faq" className={`${pad} scroll-mt-14 bg-page py-32`}>
        <Reveal><h2 className={heading}>Before you book</h2></Reveal>
        <div className="mt-14">
          {faqs.map(([question, answer]) => (
            <details key={question} className="border-t border-line py-7">
              <summary className="cursor-pointer text-xl font-semibold md:text-2xl">{question}</summary>
              <p className="mt-4 max-w-2xl text-lg text-muted">{answer}</p>
            </details>
          ))}
        </div>
      </section>

      <footer className={`${pad} bg-page pb-14 pt-36 text-fg`}>
        <Reveal>
          <p className="font-display text-6xl font-semibold leading-none tracking-[-0.04em] md:text-[10vw]">
            Stay where you are.
          </p>
        </Reveal>
        <a href="#book" className={`${button} mt-10 inline-block px-7 py-3.5`}>Book a repair</a>
        <div className="mt-28 flex flex-wrap justify-between gap-4 text-muted">
          <p>{brand.name}</p>
          <a href={`mailto:${brand.email}`} className="underline">{brand.email}</a>
        </div>
      </footer>
    </main>
  );
}
