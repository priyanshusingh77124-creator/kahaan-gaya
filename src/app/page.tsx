import { Bot } from "@/components/Bot";
import { site } from "@/data/site";

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: `${site.name} (demo)`,
  url: site.url,
  description: site.description,
  applicationCategory: "FinanceApplication",
  operatingSystem: "Any",
  creator: { "@type": "Organization", name: "HeadScratch", url: "https://headscratch.vercel.app" },
};

export default function Home() {
  const { hero, how } = site;
  return (
    <main>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <Bot
        intro={
          <>
            <p className="font-sign text-2xl font-bold">{site.name}</p>
            <h1 className="mt-4 max-w-[8.5ch] font-sign text-6xl leading-[0.9] font-bold sm:text-8xl">{hero.heading}</h1>
            <p className="mt-4 max-w-[52ch] text-xl leading-normal text-pretty">{hero.text}</p>
            <p className="mt-2 max-w-[52ch] text-pretty">{hero.demo}</p>
          </>
        }
      />
      <section className="bg-steel-light">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-8 sm:py-20">
          <h2 className="font-sign text-5xl leading-none font-bold sm:text-6xl">{how.heading}</h2>
          <dl className="mt-8 grid gap-x-14 gap-y-8 md:grid-cols-2">
            {how.points.map((p) => (
              <div key={p.title}>
                <dt className="font-sign text-3xl leading-tight font-semibold">{p.title}</dt>
                <dd className="mt-1 max-w-[52ch] text-pretty">{p.text}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>
    </main>
  );
}
