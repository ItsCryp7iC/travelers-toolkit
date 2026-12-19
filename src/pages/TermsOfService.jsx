import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';

export default function TermsOfService() {
  useEffect(() => {
    document.title = "Traveler's Toolkit — Terms of Service";
  }, []);

  return (
    <div className="max-w-4xl mx-auto py-8 px-4 sm:px-6">
      <div className="mb-8">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-sm text-[var(--muted,#8B8BA0)] hover:text-white transition-colors mb-4"
        >
          ← Back to Dashboard
        </Link>
        <h1 className="text-3xl font-bold tracking-tight text-[var(--text,#E8E3D5)] mb-2">
          Terms of Service
        </h1>
        <p className="text-xs text-[var(--muted,#8B8BA0)]">
          Last updated: December 20, 2026
        </p>
      </div>

      <div className="space-y-8 [overflow-wrap:anywhere] text-[var(--text,#E8E3D5)] leading-relaxed text-sm md:text-base">
        <section className="p-6 rounded-2xl bg-[#0b101b]/80 border border-[var(--border,#2b3245)] backdrop-blur-md">
          <h2 className="text-lg font-bold text-primary mb-3">
            1. Agreement to Terms
          </h2>
          <p className="text-[var(--muted,#8B8BA0)] leading-relaxed">
            By accessing or using Traveler&apos;s Toolkit, you agree to be bound
            by these Terms of Service. If you do not agree to these terms,
            please discontinue use of the application.
          </p>
        </section>

        <section className="p-6 rounded-2xl bg-[#0b101b]/80 border border-[var(--border,#2b3245)] backdrop-blur-md">
          <h2 className="text-lg font-bold text-primary mb-3">
            2. What the Toolkit does
          </h2>
          <p className="text-[var(--muted,#8B8BA0)] leading-relaxed mb-3 last:mb-0">
            Traveler&apos;s Toolkit is an independent, non-commercial fan tool
            for Genshin Impact. You can plan character and weapon upgrades,
            estimate farming and crafting needs, manage inventory, track
            achievements, review Activity History and browse Character Builds.
          </p>
          <p className="text-[var(--muted,#8B8BA0)] leading-relaxed mb-3 last:mb-0">
            Build rankings, rotations and stat priorities reflect community
            recommendations at the time of the catalog update. A suggested role
            is a starting point. Check team assumptions, equipment, game version
            and work-in-progress notes before spending resources.
          </p>
        </section>

        <section className="p-6 rounded-2xl bg-[#0b101b]/80 border border-[var(--border,#2b3245)] backdrop-blur-md">
          <h2 className="text-lg font-bold text-primary mb-3">
            3. Ownership and attribution
          </h2>
          <p className="text-[var(--muted,#8B8BA0)] leading-relaxed mb-3 last:mb-0">
            Traveler&apos;s Toolkit is independent of HoYoverse, COGNOSPHERE
            PTE. LTD. and miHoYo. They do not sponsor or endorse this project.
            Genshin Impact names, artwork, icons, fonts and other game materials
            belong to their respective rights holders.
          </p>
          <p className="text-[var(--muted,#8B8BA0)] leading-relaxed mb-3 last:mb-0">
            The{' '}
            <a
              className="text-primary underline"
              href="https://github.com/ItsCryp7iC/travelers-toolkit/blob/main/LICENSE"
            >
              MIT License
            </a>{' '}
            covers Toolkit software. The software license grants no rights to
            game assets or third-party editorial content.
          </p>
          <p className="text-[var(--muted,#8B8BA0)] leading-relaxed mb-3 last:mb-0">
            The Character Builds page displays community recommendations from
            the Genshin Impact Helper Team. Contributors retain copyright in
            their rankings, rotations, notes, and other editorial content.
            Before reusing this material, read the{' '}
            <a
              className="text-primary underline"
              href="https://github.com/ItsCryp7iC/travelers-toolkit/blob/main/THIRD_PARTY_CONTENT.md"
            >
              third-party content notice
            </a>
            , credit the original contributors, and check the applicable reuse
            terms.
          </p>
        </section>

        <section className="p-6 rounded-2xl bg-[#0b101b]/80 border border-[var(--border,#2b3245)] backdrop-blur-md">
          <h2 className="text-lg font-bold text-primary mb-3">
            4. Accounts, imports and backups
          </h2>
          <p className="text-[var(--muted,#8B8BA0)] leading-relaxed mb-3 last:mb-0">
            Use only accounts and data you are authorized to access. Follow the
            terms of Google, HoYoverse and any other services you use. Protect
            your credentials, session cookies and exports. Never include them in
            public bug reports.
          </p>
          <p className="text-[var(--muted,#8B8BA0)] leading-relaxed mb-3 last:mb-0">
            Optional HoYoLAB sign-in or manual cookie entry lets our backend
            request read-only game data on your behalf. Review proposed
            character and weapon matches before applying them. Changes affect
            your Toolkit records. Providers may change or restrict access,
            including login verification through GeeTest.
          </p>
          <p className="text-[var(--muted,#8B8BA0)] leading-relaxed mb-3 last:mb-0">
            Imports, restores and resets may overwrite or remove records. Google
            sign-in can restore a backup automatically when your roster, tracked
            weapons and inventory are empty. Keep your own copies before making
            changes. Export Activity History separately. See the{' '}
            <Link className="text-primary underline" to="/privacy">
              Privacy Policy
            </Link>{' '}
            for storage, account and deletion controls.
          </p>
        </section>

        <section className="p-6 rounded-2xl bg-[#0b101b]/80 border border-[var(--border,#2b3245)] backdrop-blur-md">
          <h2 className="text-lg font-bold text-primary mb-3">
            5. Disclaimer of Warranties
          </h2>
          <p className="text-[var(--muted,#8B8BA0)] leading-relaxed mb-3">
            Traveler&apos;s Toolkit is provided on an &quot;AS IS&quot; and
            &quot;AS AVAILABLE&quot; basis without warranties of any kind,
            whether express or implied, including but not limited to implied
            warranties of merchantability, fitness for a particular purpose, or
            non-infringement.
          </p>
          <p className="text-[var(--muted,#8B8BA0)] leading-relaxed">
            Calculations, sync results and community guides can be incomplete or
            out of date. We cannot guarantee uninterrupted access, successful
            backups or recovery of lost records. These limits apply only where
            permitted by law.
          </p>
        </section>

        <section className="p-6 rounded-2xl bg-[#0b101b]/80 border border-[var(--border,#2b3245)] backdrop-blur-md">
          <h2 className="text-lg font-bold text-primary mb-3">
            6. Limitation of Liability
          </h2>
          <p className="text-[var(--muted,#8B8BA0)] leading-relaxed">
            To the maximum extent permitted by applicable law, the creators and
            contributors of Traveler&apos;s Toolkit shall not be liable for any
            indirect, incidental, special, consequential, or punitive damages
            arising from your access to or use of the application.
          </p>
        </section>

        <section className="p-6 rounded-2xl bg-[#0b101b]/80 border border-[var(--border,#2b3245)] backdrop-blur-md">
          <h2 className="text-lg font-bold text-primary mb-3">
            7. Modifications & Termination
          </h2>
          <p className="text-[var(--muted,#8B8BA0)] leading-relaxed">
            We reserve the right to modify these Terms of Service at any time.
            Your continued use of the application following the posting of
            revised terms signifies your acceptance. You may stop using the
            application at any time. Disconnect linked accounts and remove local
            and cloud copies separately if you want to delete your data.
          </p>
        </section>
      </div>
    </div>
  );
}
