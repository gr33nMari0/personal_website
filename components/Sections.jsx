import profile, { asset, emphasize } from "@/lib/data";
import { ExternalLink, Download } from "@/lib/icons";

/* ── Shared pieces ─────────────────────────────────────────────────────── */

/** Text where **spans** from the data file become accent-coloured. */
export function Rich({ text, as: Tag = "p", className }) {
  return (
    <Tag className={className}>
      {emphasize(text).map((part, i) =>
        i % 2 === 1 ? (
          <strong key={i} className="font-medium text-ink">{part}</strong>
        ) : (
          <span key={i}>{part}</span>
        )
      )}
    </Tag>
  );
}

function Section({ id, heading, band = false, children, intro }) {
  return (
    <section id={id} className={`py-16 sm:py-20 ${band ? "bg-surface-2" : ""}`} aria-labelledby={`${id}-heading`}>
      <div className="container">
        <h2 id={`${id}-heading`} className="section-heading mb-8">{heading}</h2>
        {intro}
        {children}
      </div>
    </section>
  );
}

export function TextLink({ href, children, download }) {
  const external = /^https?:\/\//.test(href);
  return (
    <a
      href={href}
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      {...(download ? { download } : {})}
      className="inline-flex items-center gap-1.5 text-sm font-medium text-primary link-underline"
    >
      {children}
      {external ? <ExternalLink size={12} /> : download ? <Download size={12} /> : null}
    </a>
  );
}

function Meta({ children }) {
  return <p className="font-mono text-xs text-muted">{children}</p>;
}

function Bullets({ items, className = "" }) {
  return (
    <ul className={`list-disc space-y-2 pl-5 text-sm leading-relaxed text-muted marker:text-primary/60 ${className}`}>
      {items.map((t) => <Rich key={t} as="li" text={t} />)}
    </ul>
  );
}

/* ── Sections ──────────────────────────────────────────────────────────── */

export function About() {
  const a = profile.about;
  if (!a?.visible) return null;
  return (
    <Section id="about" heading={a.heading}>
      <div className="grid gap-10 lg:grid-cols-[1.4fr_0.6fr]">
        <div className="max-w-prose space-y-4 leading-relaxed text-muted">
          {a.paragraphs.map((t) => <Rich key={t} text={t} />)}
          {a.motto && <p className="text-sm italic">{a.motto}</p>}
        </div>
        {a.facts?.length > 0 && (
          <dl className="grid h-fit grid-cols-2 gap-x-6 gap-y-5 border-t border-line/10 pt-6 lg:grid-cols-1 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
            {a.facts.map((f) => (
              <div key={f.label}>
                <dt className="font-mono text-xs text-muted">{f.label}</dt>
                <dd className="font-display text-sm font-semibold">{f.value}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>
    </Section>
  );
}

export function Now() {
  const n = profile.now;
  if (!n?.visible || !n.items?.length) return null;
  return (
    <Section id="now" heading={n.heading} band>
      <div className="grid gap-5 md:grid-cols-3">
        {n.items.map((item) => (
          <article key={item.label} className="card flex flex-col p-5">
            <p className="mb-2 font-mono text-xs uppercase tracking-wider text-primary">{item.label}</p>
            <h3 className="mb-2 font-display text-base font-bold leading-snug">{item.title}</h3>
            <p className="mb-4 text-sm leading-relaxed text-muted">{item.detail}</p>
            {item.tags?.length > 0 && (
              <ul className="mb-4 flex flex-wrap gap-1.5">
                {item.tags.map((t) => <li key={t} className="chip">{t}</li>)}
              </ul>
            )}
            {item.link?.href && (
              <div className="mt-auto"><TextLink href={item.link.href}>{item.link.label}</TextLink></div>
            )}
          </article>
        ))}
      </div>
      {n.shelf && <p className="mt-6 max-w-prose text-sm text-muted">{n.shelf}</p>}
    </Section>
  );
}

export function Cssa() {
  const c = profile.cssa;
  if (!c?.visible) return null;
  const prev = c.previous;
  return (
    <Section id="cssa" heading={c.heading}>
      <div className="mb-6">
        <p className="font-display text-sm font-medium text-primary">
          <a href={c.orgUrl} target="_blank" rel="noopener noreferrer" className="link-underline">{c.org}</a>
        </p>
        <Meta>{c.period}</Meta>
      </div>
      <div className="grid gap-10 lg:grid-cols-2">
        <div className="max-w-prose space-y-4 leading-relaxed text-muted">
          {c.paragraphs.map((t) => <Rich key={t} text={t} />)}
        </div>
        {prev && (
          <div className="card p-6">
            <h3 className="font-display text-base font-bold">The year before: {prev.role}</h3>
            <div className="mb-4"><Meta>{prev.period}</Meta></div>
            <Bullets items={prev.points} />
            {prev.link?.href && (
              <div className="mt-5"><TextLink href={prev.link.href}>{prev.link.label}</TextLink></div>
            )}
          </div>
        )}
      </div>
    </Section>
  );
}

export function TechFest() {
  const t = profile.techfest;
  if (!t?.visible) return null;
  return (
    <Section id="techfest" heading={t.heading} band>
      <div className="mb-8">
        <p className="font-display text-sm font-medium text-primary">{t.role}</p>
        <Meta>{t.period}</Meta>
      </div>
      <p className="mb-10 max-w-prose leading-relaxed text-muted">{t.summary}</p>

      {t.stats?.length > 0 && (
        <dl className="mb-10 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-line/10 bg-line/10 sm:grid-cols-4">
          {t.stats.map((s) => (
            <div key={s.label} className="flex flex-col-reverse justify-end bg-surface p-5">
              <dt className="text-sm text-muted">{s.label}</dt>
              <dd className="font-display text-3xl font-bold text-primary">{s.value}</dd>
            </div>
          ))}
        </dl>
      )}

      <Bullets items={t.points} className="max-w-prose text-[0.95rem]" />

      {(t.cta || t.links?.length > 0) && (
        <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
          {t.cta && <p className="w-full text-sm text-ink sm:w-auto">{t.cta}</p>}
          {t.links?.map((l) => <TextLink key={l.href} href={l.href}>{l.label}</TextLink>)}
        </div>
      )}
    </Section>
  );
}

export function Leadership() {
  const l = profile.leadership;
  if (!l?.visible || !l.items?.length) return null;
  return (
    <Section id="leadership" heading={l.heading}>
      <div className="grid gap-5 md:grid-cols-3">
        {l.items.map((item) => (
          <article key={item.role + item.org} className="card p-5">
            <h3 className="font-display text-base font-bold leading-snug">{item.role}</h3>
            <p className="mb-1 font-display text-sm font-medium text-primary">{item.org}</p>
            <div className="mb-3"><Meta>{item.period}</Meta></div>
            <p className="text-sm leading-relaxed text-muted">{item.description}</p>
          </article>
        ))}
      </div>
    </Section>
  );
}

export function Credentials() {
  const c = profile.credentials;
  if (!c?.visible) return null;
  const cert = profile.documents?.certificate;
  return (
    <Section id="credentials" heading={c.heading} band>
      <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="space-y-6">
          {c.certifications?.map((x) => (
            <article key={x.name} className="card p-6">
              <h3 className="font-display text-lg font-bold">{x.name}</h3>
              <p className="font-display text-sm font-medium text-primary">{x.issuer}</p>
              <div className="mb-4"><Meta>{x.date}</Meta></div>
              <div className="mb-5 flex flex-wrap gap-x-6 gap-y-2">
                {x.verifyUrl && <TextLink href={x.verifyUrl}>Verify on Credly</TextLink>}
                {cert?.enabled && (
                  <TextLink href={asset(cert.path)} download={cert.downloadName}>{cert.label}</TextLink>
                )}
              </div>
              {x.takeaways?.length > 0 && (
                <>
                  <h4 className="mb-2 text-sm font-semibold">{x.takeawaysTitle}</h4>
                  <Bullets items={x.takeaways} />
                </>
              )}
            </article>
          ))}
          {c.inProgress?.map((x) => (
            <article key={x.name} className="card border-dashed p-5">
              <p className="mb-1 font-mono text-xs uppercase tracking-wider text-primary">In progress</p>
              <h3 className="font-display text-base font-bold">{x.name}</h3>
              <p className="text-sm text-muted">{x.detail}</p>
            </article>
          ))}
        </div>

        {c.education?.length > 0 && (
          <div>
            <h3 className="mb-4 font-display text-base font-bold">Education</h3>
            <ol className="space-y-6 border-l border-line/15 pl-5">
              {c.education.map((e) => (
                <li key={e.title}>
                  <h4 className="font-display text-sm font-bold">{e.title}</h4>
                  <p className="text-sm font-medium text-primary">{e.org}</p>
                  <div className="mb-1"><Meta>{e.period}</Meta></div>
                  <p className="text-sm leading-relaxed text-muted">{e.description}</p>
                </li>
              ))}
            </ol>
          </div>
        )}
      </div>
    </Section>
  );
}

export function Recognition() {
  const r = profile.recognition;
  if (!r?.visible || !r.items?.length) return null;
  return (
    <Section id="recognition" heading={r.heading}>
      <ul className="divide-y divide-line/10 border-y border-line/10">
        {r.items.map((item) => (
          <li key={item.title} className="grid gap-1 py-4 sm:grid-cols-[5rem_1fr] sm:gap-6">
            <span className="font-mono text-sm text-primary">{item.year}</span>
            <div>
              <p className="font-display font-semibold">{item.title}</p>
              <p className="text-sm text-muted">{item.detail}</p>
            </div>
          </li>
        ))}
      </ul>
    </Section>
  );
}

export function Skills() {
  const s = profile.skills;
  if (!s?.visible || !s.groups?.length) return null;
  return (
    <Section id="skills" heading={s.heading} band>
      <div className="grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
        {s.groups.map((g) => (
          <div key={g.title}>
            <h3 className="mb-3 font-display text-sm font-semibold">{g.title}</h3>
            <ul className="flex flex-wrap gap-1.5">
              {g.items.map((item) => <li key={item} className="chip">{item}</li>)}
            </ul>
          </div>
        ))}
      </div>
    </Section>
  );
}

export function Conferences() {
  const c = profile.conferences;
  if (!c?.visible) return null;
  return (
    <Section id="conferences" heading={c.heading}>
      <div className="grid gap-8 lg:grid-cols-2">
        {c.featured?.title && (
          <article className="card h-fit p-6">
            <h3 className="font-display text-base font-bold">{c.featured.title}</h3>
            <p className="mb-3 text-sm font-medium text-primary">{c.featured.note}</p>
            <p className="text-sm leading-relaxed text-muted">{c.featured.description}</p>
          </article>
        )}
        {c.items?.length > 0 && <Bullets items={c.items} />}
      </div>
    </Section>
  );
}

export function Work() {
  const w = profile.work;
  if (!w?.visible || !w.items?.length) return null;
  return (
    <Section id="work" heading={w.heading} band>
      <div className="space-y-6">
        {w.items.map((job) => (
          <article key={job.role + job.org} className="card max-w-3xl p-6">
            <h3 className="font-display text-base font-bold">{job.role}</h3>
            <p className="font-display text-sm font-medium text-primary">{job.org}</p>
            <div className="mb-4"><Meta>{job.period}</Meta></div>
            <Bullets items={job.points} />
          </article>
        ))}
      </div>
    </Section>
  );
}
