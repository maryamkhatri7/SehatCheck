import { useState } from "react";
import { Link } from "react-router-dom";
import { Activity, Globe, Mail, Share2 } from "lucide-react";
import Modal from "./Modal";

const SOCIALS = ["Facebook", "Instagram", "X (Twitter)", "LinkedIn"];

export default function Footer() {
  const [socialOpen, setSocialOpen] = useState(false);

  return (
    <footer className="mt-24 border-t border-[var(--color-border)] bg-white">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-10 sm:grid-cols-2 sm:px-6 sm:py-14 md:grid-cols-4">
        <div>
          <Link to="/" className="flex items-center gap-2">
            <Activity size={20} className="text-[var(--color-primary)]" strokeWidth={2.5} />
            <span className="font-display text-lg font-semibold">
              Sehat<span className="text-[var(--color-primary)]">Check</span>
            </span>
          </Link>
          <p className="mt-3 text-sm text-[var(--color-ink-soft)]">
            Guided symptom triage and doctor booking, built to feel like a
            real consultation.
          </p>
        </div>

        <div>
          <h4 className="text-xs font-semibold uppercase tracking-wide text-[var(--color-ink-soft)]">
            Product
          </h4>
          <ul className="mt-3 space-y-2 text-sm text-[var(--color-ink-soft)]">
            <li><Link to="/symptom-checker" className="transition-colors hover:text-[var(--color-primary)] hover:underline underline-offset-2">Symptom Checker</Link></li>
            <li><Link to="/doctors" className="transition-colors hover:text-[var(--color-primary)] hover:underline underline-offset-2">Find a Doctor</Link></li>
            <li><Link to="/signup" className="transition-colors hover:text-[var(--color-primary)] hover:underline underline-offset-2">Join as a Doctor</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="text-xs font-semibold uppercase tracking-wide text-[var(--color-ink-soft)]">
            Company
          </h4>
          <ul className="mt-3 space-y-2 text-sm text-[var(--color-ink-soft)]">
            <li><Link to="/about" className="transition-colors hover:text-[var(--color-primary)] hover:underline underline-offset-2">About</Link></li>
            <li><Link to="/privacy-policy" className="transition-colors hover:text-[var(--color-primary)] hover:underline underline-offset-2">Privacy Policy</Link></li>
            <li><Link to="/terms-of-service" className="transition-colors hover:text-[var(--color-primary)] hover:underline underline-offset-2">Terms of Service</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="text-xs font-semibold uppercase tracking-wide text-[var(--color-ink-soft)]">
            Get in touch
          </h4>
          <div className="mt-3 flex flex-wrap gap-3">
            <a
              href="mailto:support@sehatcheck.com"
              className="rounded-full border border-[var(--color-border)] p-2 text-[var(--color-ink-soft)] transition-colors hover:border-[var(--color-primary)] hover:text-[var(--color-primary)]"
              aria-label="Email"
              data-cursor="Email"
            >
              <Mail size={16} />
            </a>
            <Link
              to="/about"
              className="rounded-full border border-[var(--color-border)] p-2 text-[var(--color-ink-soft)] transition-colors hover:border-[var(--color-primary)] hover:text-[var(--color-primary)]"
              aria-label="About"
              data-cursor="About"
            >
              <Globe size={16} />
            </Link>
            <button
              type="button"
              onClick={() => setSocialOpen(true)}
              className="rounded-full border border-[var(--color-border)] p-2 text-[var(--color-ink-soft)] transition-colors hover:border-[var(--color-primary)] hover:text-[var(--color-primary)]"
              aria-label="Social media"
              data-cursor="Follow"
            >
              <Share2 size={16} />
            </button>
          </div>
        </div>
      </div>

      <div className="border-t border-[var(--color-border)] py-5 text-center text-xs text-[var(--color-ink-soft)]">
        © {new Date().getFullYear()} SehatCheck. A student/portfolio project — not a substitute for professional medical advice.
      </div>

      <Modal open={!!socialOpen} onClose={() => setSocialOpen(false)} title="Follow SehatCheck">
        <p className="text-sm text-[var(--color-ink-soft)]">
          SehatCheck is a student/portfolio project, so we haven't set up
          official social accounts yet. Here's what's planned:
        </p>
        <ul className="mt-4 space-y-2">
          {SOCIALS.map((s) => (
            <li
              key={s}
              className="flex items-center justify-between rounded-xl border border-[var(--color-border)] px-4 py-2.5 text-sm"
            >
              <span className="font-medium text-[var(--color-ink)]">{s}</span>
              <span className="rounded-full bg-[var(--color-gold-soft)] px-2.5 py-0.5 text-xs font-medium text-[var(--color-gold)]">
                Coming soon
              </span>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-sm text-[var(--color-ink-soft)]">
          Want to reach us in the meantime? Email{" "}
          <a href="mailto:support@sehatcheck.com" className="font-medium text-[var(--color-primary)] hover:underline">
            support@sehatcheck.com
          </a>
          .
        </p>
      </Modal>
    </footer>
  );
}
