import profile, { asset } from "@/lib/data";
import { Mail, Download, ExternalLink, Shield, SOCIAL_ICONS } from "@/lib/icons";
import ContactForm from "./ContactForm";

export function Contact() {
  const cs = profile.contactSection;
  if (!cs?.visible) return null;
  const email = profile.contact.email;
  const socials = profile.socials?.visible ? profile.socials.items : [];
  const { resume, certificate } = profile.documents || {};

  return (
    <section id="contact" className="py-16 sm:py-20" aria-labelledby="contact-heading">
      <div className="container">
        <h2 id="contact-heading" className="section-heading mb-6">{cs.heading}</h2>
        <p className="mb-10 max-w-prose leading-relaxed text-muted">{cs.blurb}</p>

        <div className="grid gap-10 lg:grid-cols-[1fr_0.8fr]">
          <ContactForm />

          <div className="space-y-8">
            <ul className="space-y-3">
              {email && (
                <li>
                  <a href={`mailto:${email}`} className="flex items-center gap-3 text-sm hover:text-primary">
                    <span className="text-primary"><Mail size={18} /></span>
                    <span className="break-all link-underline">{email}</span>
                  </a>
                </li>
              )}
              {socials.map((s) => {
                const Icon = SOCIAL_ICONS[s.icon] || SOCIAL_ICONS.link;
                return (
                  <li key={s.href}>
                    <a
                      href={s.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-3 text-sm hover:text-primary"
                    >
                      <span className="text-primary"><Icon size={18} /></span>
                      <span className="link-underline">{s.label}</span>
                      <span className="text-muted/60"><ExternalLink size={11} /></span>
                    </a>
                  </li>
                );
              })}
            </ul>

            {(resume?.enabled || certificate?.enabled) && (
              <div className="flex flex-wrap gap-3 border-t border-line/10 pt-6">
                {resume?.enabled && (
                  <a href={asset(resume.path)} download={resume.downloadName} className="btn-primary">
                    <Download size={15} /> {resume.label}
                  </a>
                )}
                {certificate?.enabled && (
                  <a href={asset(certificate.path)} download={certificate.downloadName} className="btn-outline">
                    <Download size={15} /> {certificate.contactLabel || certificate.label}
                  </a>
                )}
              </div>
            )}

            {cs.qr?.visible && (
              <figure className="flex items-center gap-4 border-t border-line/10 pt-6">
                {/* White backing keeps the code scannable in both themes */}
                <div className="rounded-lg bg-white p-2">
                  <img src={asset("/qr.svg")} alt={`QR code linking to ${profile.site.origin}`} width="96" height="96" loading="lazy" />
                </div>
                <figcaption className="font-mono text-xs text-muted">{cs.qr.caption}</figcaption>
              </figure>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

export function Footer() {
  return (
    <footer className="border-t border-line/10 bg-surface-2 py-8">
      <div className="container flex flex-col items-center justify-between gap-3 text-center sm:flex-row sm:text-left">
        <p className="flex items-center gap-2 font-mono text-xs text-muted">
          <span className="text-primary/70"><Shield size={14} /></span>
          {profile.footer.line}
        </p>
        <p className="max-w-md font-mono text-xs text-muted">{profile.footer.privacyNote}</p>
      </div>
    </footer>
  );
}
