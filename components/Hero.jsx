import profile, { asset } from "@/lib/data";
import { MapPin, Mail, Download, SOCIAL_ICONS } from "@/lib/icons";

export default function Hero() {
  const p = profile.person;
  const resume = profile.documents?.resume;
  const socials = profile.socials?.visible ? profile.socials.items : [];

  return (
    <section id="top" className="relative pb-16 pt-28 sm:pb-20 sm:pt-36">
      <div className="container">
        <div className="grid items-center gap-10 md:grid-cols-[1fr_auto]">
          <div>
            <img
              src={asset(p.photo)}
              alt={p.photoAlt}
              width="80"
              height="80"
              className="mb-6 h-20 w-20 rounded-full border border-line/10 object-cover md:hidden"
            />

            <h1 className="mb-3 font-display text-4xl font-bold leading-tight sm:text-5xl lg:text-6xl">
              {p.firstName} <span className="text-primary">{p.lastName}</span>
            </h1>
            <p className="font-display text-lg font-medium sm:text-xl">{p.headline}</p>
            <p className="mb-1 font-display text-base text-muted sm:text-lg">{p.role}</p>
            <p className="mb-8 flex items-center gap-1.5 text-sm text-muted">
              <span className="text-primary/70"><MapPin size={13} /></span>
              {p.location}
            </p>

            <p className="mb-4 max-w-xl border-l-2 border-primary/60 pl-4 text-lg leading-relaxed">{p.lead}</p>
            <p className="mb-8 max-w-xl leading-relaxed text-muted">{p.tagline}</p>

            <div className="mb-8 flex flex-wrap gap-3">
              {resume?.enabled && (
                <a href={asset(resume.path)} download={resume.downloadName} className="btn-primary">
                  <Download size={15} /> {resume.label}
                </a>
              )}
              <a href="#contact" className={resume?.enabled ? "btn-outline" : "btn-primary"}>
                <Mail size={15} /> Get in touch
              </a>
            </div>

            {socials.length > 0 && (
              <ul className="flex flex-wrap items-center gap-x-5 gap-y-2">
                {socials.map((s) => {
                  const Icon = SOCIAL_ICONS[s.icon] || SOCIAL_ICONS.link;
                  return (
                    <li key={s.href}>
                      <a
                        href={s.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-2 py-1 text-sm text-muted transition-colors hover:text-primary"
                      >
                        <Icon size={16} />
                        <span>{s.label}</span>
                      </a>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <div className="hidden md:block">
            {/* Plain <img>: static export has no image server; dimensions prevent layout shift. */}
            <img
              src={asset(p.photo)}
              alt={p.photoAlt}
              width="280"
              height="320"
              fetchPriority="high"
              className="h-80 w-64 rounded-xl border border-line/10 object-cover lg:w-72"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
