import { Link } from 'react-router-dom';
import { BrandLogo } from '../../components/brand/BrandLockup';

type LegalPageProps = {
  title: string;
  updated: string;
  children: React.ReactNode;
};

function LegalShell({ title, updated, children }: LegalPageProps) {
  return (
    <div className="landing-page min-h-screen bg-[#0c0c0c] font-landing text-stone-300 antialiased">
      <header className="border-b border-white/10">
        <div className="landing-shell flex h-16 items-center justify-between">
          <Link to="/" className="flex min-w-0 items-center gap-3" aria-label="nexStayIn home">
            <BrandLogo className="h-10 w-10 shrink-0 object-contain sm:h-11 sm:w-11" />
            <span className="truncate font-landing-display text-lg font-bold tracking-tight text-white sm:text-xl">
              nexStayIn
            </span>
          </Link>
          <Link to="/" className="text-sm font-semibold text-stone-400 transition hover:text-white">
            Back to home
          </Link>
        </div>
      </header>

      <main className="landing-shell py-14 sm:py-20">
        <p className="text-xs font-bold uppercase tracking-widest text-stone-500">Legal</p>
        <h1 className="mt-3 font-landing-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
          {title}
        </h1>
        <p className="mt-2 text-sm text-stone-500">Last updated {updated}</p>
        <div className="prose prose-invert mt-10 max-w-3xl space-y-5 text-sm font-medium leading-relaxed text-stone-300">
          {children}
        </div>
      </main>
    </div>
  );
}

export function PrivacyPage() {
  return (
    <LegalShell title="Privacy Policy" updated="August 2026">
      <p>
        nexStayIn (“we”, “us”) provides property operations software for PG and hostel owners. This
        policy explains what information we collect and how we use it.
      </p>
      <h2 className="font-landing-display text-lg font-bold text-white">Information we collect</h2>
      <p>
        Account details (name, email, phone), property and tenant operational data you enter in the
        dashboard, payment metadata from Razorpay, and basic device/log information needed to secure
        the service.
      </p>
      <h2 className="font-landing-display text-lg font-bold text-white">How we use it</h2>
      <p>
        To operate nexStayIn, process subscriptions, support check-ins and billing workflows, prevent
        fraud/abuse, and improve reliability. We do not sell your personal data.
      </p>
      <h2 className="font-landing-display text-lg font-bold text-white">Sharing</h2>
      <p>
        We share data only with processors required to run the product (for example hosting and
        payment providers), when required by law, or with your direction (such as inviting team
        members).
      </p>
      <h2 className="font-landing-display text-lg font-bold text-white">Contact</h2>
      <p>
        Questions about privacy:{' '}
        <a className="text-violet-300 underline-offset-2 hover:underline" href="mailto:support@stayid.app">
          support@stayid.app
        </a>
        .
      </p>
    </LegalShell>
  );
}

export function TermsPage() {
  return (
    <LegalShell title="Terms of Service" updated="August 2026">
      <p>
        By creating a nexStayIn account or using the platform, you agree to these terms. If you use
        nexStayIn on behalf of a business, you represent that you can bind that business.
      </p>
      <h2 className="font-landing-display text-lg font-bold text-white">The service</h2>
      <p>
        nexStayIn provides software for identity-assisted check-in, occupancy, payments operations, and
        related property workflows. Features may change as we improve the product.
      </p>
      <h2 className="font-landing-display text-lg font-bold text-white">Accounts & billing</h2>
      <p>
        You are responsible for credentials issued to your organization and for lawful use of tenant
        data you store. Subscriptions are billed via Razorpay according to the plan you select.
      </p>
      <h2 className="font-landing-display text-lg font-bold text-white">Acceptable use</h2>
      <p>
        Do not misuse nexStayIn, attempt unauthorized access, or process data in ways that violate
        applicable law. We may suspend accounts that put the platform or other customers at risk.
      </p>
      <h2 className="font-landing-display text-lg font-bold text-white">Contact</h2>
      <p>
        Terms questions:{' '}
        <a className="text-violet-300 underline-offset-2 hover:underline" href="mailto:support@stayid.app">
          support@stayid.app
        </a>
        .
      </p>
    </LegalShell>
  );
}
