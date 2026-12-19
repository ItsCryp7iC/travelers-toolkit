import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';

export default function PrivacyPolicy() {
  useEffect(() => {
    document.title = "Traveler's Toolkit — Privacy Policy";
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
          Privacy Policy
        </h1>
        <p className="text-xs text-[var(--muted,#8B8BA0)]">
          Last updated: December 20, 2026
        </p>
      </div>

      <div className="space-y-8 [overflow-wrap:anywhere] text-[var(--text,#E8E3D5)] leading-relaxed text-sm md:text-base">
        <section className="p-6 rounded-2xl bg-[#0b101b]/80 border border-[var(--border,#2b3245)] backdrop-blur-md">
          <h2 className="text-lg font-bold text-primary mb-3">1. Overview</h2>
          <p className="text-[var(--muted,#8B8BA0)] leading-relaxed mb-3 last:mb-0">
            Traveler&apos;s Toolkit is an independent fan project. You can plan
            progression and browse Character Builds without an account. The
            planner saves your work in this browser. Google Drive backups and
            HoYoLAB access are optional and use our backend.
          </p>
        </section>

        <section className="p-6 rounded-2xl bg-[#0b101b]/80 border border-[var(--border,#2b3245)] backdrop-blur-md">
          <h2 className="text-lg font-bold text-primary mb-3">
            2. What stays in your browser
          </h2>
          <p className="text-[var(--muted,#8B8BA0)] leading-relaxed mb-3 last:mb-0">
            We use <code>localStorage</code> for your roster, tracked weapons,
            inventory, goals, resin information, achievement progress,
            preferences and last character sync time. Anyone using the same
            browser profile may see these records. They can remain after you
            disconnect an account.
          </p>
          <p className="text-[var(--muted,#8B8BA0)] leading-relaxed mb-3 last:mb-0">
            <strong>Activity History</strong> keeps a separate local record of
            actions such as edits, imports and backups. Entries may include
            timestamps, item names, changed values and file names. Older entries
            are pruned as the history approaches 1,000 events or its storage
            limit. You can export, import or clear history on the Activity
            History page.
          </p>
          <p className="text-[var(--muted,#8B8BA0)] leading-relaxed mb-3 last:mb-0">
            The browser reads imported files locally. Applied changes can become
            part of later backups. Standard JSON backups include your roster,
            tracked weapons, inventory, achievement progress, server region,
            display time zone and database builder preference. They exclude
            Activity History, login credentials and session cookies. Keep
            exported files private.
          </p>
        </section>

        <section className="p-6 rounded-2xl bg-[#0b101b]/80 border border-[var(--border,#2b3245)] backdrop-blur-md">
          <h2 className="text-lg font-bold text-primary mb-3">
            3. Google account and Drive backups
          </h2>
          <p className="text-[var(--muted,#8B8BA0)] leading-relaxed mb-3 last:mb-0">
            When you connect Google, the backend requests your profile name,
            email address and picture to identify the connected account. It
            exchanges authorization codes with Google and stores tokens in an
            encrypted <code>HttpOnly</code> cookie (
            <code>tt_google_session</code>) set for 30 days. Refreshing the
            session can renew that period. A separate OAuth state cookie lasts
            up to 10 minutes.
          </p>
          <p className="text-[var(--muted,#8B8BA0)] leading-relaxed mb-3 last:mb-0">
            The <code>drive.appdata</code> permission lets the backend manage
            Toolkit backups in the app&apos;s hidden Google Drive folder. It
            gives no access to your ordinary Drive files. Backup contents pass
            through the backend when you save or restore them. Manual backups
            rotate, with a target of five copies.
          </p>
          <p className="text-[var(--muted,#8B8BA0)] leading-relaxed mb-3 last:mb-0">
            Auto-Backup is off by default. When enabled, selected changes save a
            local snapshot and, while connected, update one automatic Drive
            backup. Signing in with an empty roster, tracked weapons list and
            inventory can automatically restore a cloud backup, even if you have
            other local progress.
          </p>
          <p className="text-[var(--muted,#8B8BA0)] leading-relaxed mb-3 last:mb-0">
            <strong>Google API Limited Use Disclosure.</strong> Our use and
            transfer of information received from Google APIs follows the{' '}
            <a
              className="text-primary underline"
              href="https://developers.google.com/terms/api-services-user-data-policy"
            >
              Google API Services User Data Policy
            </a>
            , including its Limited Use requirements. We use this data only for
            connected account and backup features. We do not sell it or use it
            for advertising or model training.
          </p>
        </section>

        <section className="p-6 rounded-2xl bg-[#0b101b]/80 border border-[var(--border,#2b3245)] backdrop-blur-md">
          <h2 className="text-lg font-bold text-primary mb-3">
            4. Optional HoYoLAB Synchronization
          </h2>
          <p className="text-[var(--muted,#8B8BA0)] leading-relaxed mb-3">
            When connected, the backend uses your session and game account
            details (such as UID and server) to request Real-Time Notes,
            achievement summaries or character and weapon data from HoYoverse.
            Notes can refresh automatically. Review the character sync preview
            before applying changes to your local records. These requests do not
            change your in-game account. Applied changes can be included in
            later Drive backups.
          </p>
          <div className="space-y-4 text-[var(--muted,#8B8BA0)]">
            <div>
              <h3 className="text-sm font-semibold text-[var(--text,#E8E3D5)] mb-1">
                A. Sign in with HoYoLAB (Automated)
              </h3>
              <ul className="list-disc list-inside space-y-1.5 pl-1">
                <li>
                  When you sign in using your HoYoverse email or username and
                  password, your credentials are transmitted over encrypted
                  HTTPS to the Traveler&apos;s Toolkit backend solely to
                  authenticate with HoYoverse official authentication endpoints.
                </li>
                <li>
                  The sign-in code ensures your password is{' '}
                  <strong className="text-[var(--text,#E8E3D5)]">
                    never stored
                  </strong>{' '}
                  in a persistent database, local storage (
                  <code className="text-xs px-1.5 py-0.5 rounded bg-black/40 text-amber-300">
                    localStorage
                  </code>{' '}
                  /{' '}
                  <code className="text-xs px-1.5 py-0.5 rounded bg-black/40 text-amber-300">
                    sessionStorage
                  </code>
                  ), or application logs.
                </li>
                <li>
                  During a multi-step login challenge (such as solving a
                  security captcha or entering an email verification code),
                  temporary authentication state including credentials may exist
                  inside a Fernet-encrypted (AES-128-CBC + HMAC-SHA256){' '}
                  <code className="text-xs px-1.5 py-0.5 rounded bg-black/40 text-amber-300">
                    HttpOnly
                  </code>
                  ,{' '}
                  <code className="text-xs px-1.5 py-0.5 rounded bg-black/40 text-amber-300">
                    SameSite=Lax
                  </code>{' '}
                  flow cookie (
                  <code className="text-xs px-1.5 py-0.5 rounded bg-black/40 text-amber-300">
                    tt_hoyolab_flow_state
                  </code>
                  ) in your browser.
                </li>
                <li>
                  This temporary flow cookie automatically expires after
                  approximately 10 minutes. The backend clears the flow cookie
                  on successful sign-in. The regular session does not contain
                  your password.
                </li>
                <li>
                  The encrypted session cookie (
                  <code className="text-xs px-1.5 py-0.5 rounded bg-black/40 text-amber-300">
                    tt_hoyolab_session
                  </code>
                  ) has a 30-day lifetime and holds community session
                  credentials such as (
                  <code className="text-xs px-1.5 py-0.5 rounded bg-black/40 text-amber-300">
                    ltuid_v2
                  </code>
                  ,{' '}
                  <code className="text-xs px-1.5 py-0.5 rounded bg-black/40 text-amber-300">
                    ltoken_v2
                  </code>
                  ) for read-only sync in an{' '}
                  <code className="text-xs px-1.5 py-0.5 rounded bg-black/40 text-amber-300">
                    HttpOnly
                  </code>{' '}
                  cookie.
                </li>
              </ul>
            </div>
            <div>
              <h3 className="text-sm font-semibold text-[var(--text,#E8E3D5)] mb-1">
                B. Manual Cookie Entry (Advanced / Fallback)
              </h3>
              <p className="leading-relaxed">
                You may alternatively provide your HoYoLAB cookie tokens (
                <code className="text-xs px-1.5 py-0.5 rounded bg-black/40 text-amber-300">
                  ltuid
                </code>
                ,{' '}
                <code className="text-xs px-1.5 py-0.5 rounded bg-black/40 text-amber-300">
                  ltoken
                </code>
                ) directly. Tokens are encrypted server-side using Fernet and
                stored in an encrypted{' '}
                <code className="text-xs px-1.5 py-0.5 rounded bg-black/40 text-amber-300">
                  HttpOnly
                </code>{' '}
                session cookie.
              </p>
            </div>
          </div>
        </section>

        <section className="p-6 rounded-2xl bg-[#0b101b]/80 border border-[var(--border,#2b3245)] backdrop-blur-md">
          <h2 className="text-lg font-bold text-primary mb-3">
            5. Third-Party Security Verification (GeeTest)
          </h2>
          <p className="text-[var(--muted,#8B8BA0)] leading-relaxed mb-3">
            When HoYoverse requires additional security verification during
            sign-in, Traveler&apos;s Toolkit dynamically loads the GeeTest
            challenge required for that verification from official GeeTest
            domains (
            <code className="text-xs px-1.5 py-0.5 rounded bg-black/40 text-amber-300">
              static.geetest.com
            </code>{' '}
            and{' '}
            <code className="text-xs px-1.5 py-0.5 rounded bg-black/40 text-amber-300">
              gcaptcha4.captchami.com
            </code>
            ).
          </p>
          <p className="text-[var(--muted,#8B8BA0)] leading-relaxed">
            As an independent third-party service, GeeTest may process technical
            information needed to deliver and validate the security verification
            challenge under its own privacy practices.
          </p>
          <p className="mt-3 text-[var(--muted,#8B8BA0)]">
            <strong>Sign-in rate limits.</strong> Where configured, the backend
            limits sign-in attempts using Upstash Redis. It sends a truncated
            hash of the client IP address, an action and a time window to count
            requests. Counters expire at the end of each 15-minute window.
          </p>
        </section>

        <section className="p-6 rounded-2xl bg-[#0b101b]/80 border border-[var(--border,#2b3245)] backdrop-blur-md">
          <h2 className="text-lg font-bold text-primary mb-3">
            6. Site requests and Character Builds
          </h2>
          <p className="text-[var(--muted,#8B8BA0)] leading-relaxed mb-3 last:mb-0">
            The hosted site uses Vercel. Your browser also requests images from
            GitHub and fonts from Google Fonts. These providers may process IP
            addresses, requested paths and browser information to deliver and
            protect their services. Their log retention depends on their own
            settings and policies.
          </p>
          <p className="text-[var(--muted,#8B8BA0)] leading-relaxed mb-3 last:mb-0">
            Character Builds loads a catalog bundled with the app. Browsing it
            does not send your roster to the Genshin Impact Helper Team.
            Character and role selections can appear in the page URL, browser
            history, hosting logs and links you share. Opening a guide or
            calculation link takes you to another site with its own privacy
            practices.
          </p>
          <p className="text-[var(--muted,#8B8BA0)] leading-relaxed mb-3 last:mb-0">
            We do not sell personal information or use advertising trackers,
            analytics SDKs or behavioral profiling.
          </p>
        </section>

        <section className="p-6 rounded-2xl bg-[#0b101b]/80 border border-[var(--border,#2b3245)] backdrop-blur-md">
          <h2 className="text-lg font-bold text-primary mb-3">
            7. How to remove your data
          </h2>
          <p className="text-[var(--muted,#8B8BA0)] leading-relaxed mb-3 last:mb-0">
            <strong>Browser.</strong> Settings → Factory Reset resets planner
            data and lets you choose whether to clear earlier Activity History.
            The reset itself can create a new entry. Clear this site&apos;s data
            in your browser to remove remaining local snapshots, preferences and
            cookies. Delete downloaded exports separately.
          </p>
          <p className="text-[var(--muted,#8B8BA0)] leading-relaxed mb-3 last:mb-0">
            <strong>Accounts.</strong> Disconnect HoYoLAB in Settings or Google
            from the account menu to clear the corresponding Toolkit session.
            This leaves imported records and Drive backups in place. You can
            also{' '}
            <a
              className="text-primary underline"
              href="https://myaccount.google.com/connections"
            >
              revoke Google access
            </a>{' '}
            in your Google Account.
          </p>
          <p className="text-[var(--muted,#8B8BA0)] leading-relaxed mb-3 last:mb-0">
            <strong>Drive.</strong> Turn off Auto-Backup and use Google
            Drive&apos;s app management settings to delete hidden app data for
            Traveler&apos;s Toolkit. This removes the cloud copies together.
            Save a local export first if you need one.
          </p>
        </section>

        <section className="p-6 rounded-2xl bg-[#0b101b]/80 border border-[var(--border,#2b3245)] backdrop-blur-md">
          <h2 className="text-lg font-bold text-primary mb-3">
            8. Questions and updates
          </h2>
          <p className="text-[var(--muted,#8B8BA0)] leading-relaxed mb-3 last:mb-0">
            We update the date above when this policy changes. For general
            questions, use{' '}
            <a
              className="text-primary underline"
              href="https://github.com/ItsCryp7iC/travelers-toolkit/issues"
            >
              GitHub Issues
            </a>
            . Issues are public. Never post passwords, verification codes,
            cookies, account identifiers or backup files. See the{' '}
            <Link className="text-primary underline" to="/terms">
              Terms of Service
            </Link>{' '}
            for usage conditions.
          </p>
        </section>
      </div>
    </div>
  );
}
