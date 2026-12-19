# 🗡️ Traveler's Toolkit

Plan Genshin Impact upgrades, check what to farm today and browse community builds. Start in your browser without an account. Connect HoYoLAB for read-only game data or Google Drive for backup and recovery.

[Open Traveler's Toolkit](https://travelers-toolkit.vercel.app/) · [Character Builds](https://travelers-toolkit.vercel.app/builds) · [Privacy Policy](https://travelers-toolkit.vercel.app/privacy) · [Terms of Service](https://travelers-toolkit.vercel.app/terms)

**Stack** — React, Vite, Zustand, TanStack Table, Tailwind CSS and an optional Python FastAPI backend.

---

## 🌟 Key Features

### Character Builds

- Search for a character, start with the suggested role or choose another. Share a specific build using the page URL.
- Compare ranked and conditional weapons, artifact sets and combinations, main stats, substats and talent priorities. Read rotation shorthand with the glossary and follow the original calculation links.
- The page loads a bundled catalog on demand. A maintainer can refresh it through the [manual sync workflow](.github/workflows/sync-character-builds.yml). Browsing builds requires no HoYoLAB login or live request to the Helper Team.

### 🗂️ Roster & Armory Management
- **High-Density Data Tables:** Built on TanStack Table for sorting, multi-select filtering, and rapid bulk review.
- **Inline Progression Editing:** Tweak current and target levels, talent nodes, and ascension phases directly within the roster view.
- **Intelligent Ascension Tracking:** Dynamic milestone indicators and conditional toggles that accurately reflect in-game progression.
- **Relational Loadouts:** Assign weapons directly to characters with bidirectional state synchronization.
- **Granular Requirements Breakdown:** Expanding columns list individual material tiers, splitting Ascension Gems into Slivers, Fragments, Chunks, and Gemstones.
- **Batch Operations:** Populate your roster with "Add All," or manage entire sets of characters and weapons through bulk edit modals.

### 🧮 Advanced Math & Calculation Engine
- **Precision Cost Generation:** A custom relational math engine determines the exact Mora, EXP, and materials required for any target state.
- **Passive & Event Support:** Auto-applies character passive talent Mora discounts for weapons, plus a toggle for 1.5x Event EXP bonuses.
- **Intelligent Ore Distribution:** Calculates the exact distribution of Mystic, Fine, and Enhancement Ores.
- **Dynamic Grand Totals:** Live-updating footer rows give a consolidated view of required materials across your entire active roster.
- **Traveler Exception Handling:** Natively calculates and aggregates the Traveler's unique 3-book rotating talent requirement.

### 🗺️ Daily Action Plan & Reminders
- **Interactive Domain Cards:** Collapsible cards group farming routes by Region, Domain, and Weekly Boss.
- **Geographical & Chronological Sorting:** Action plans sorted by release order and map region.
- **"To Farm" Metrics:** Compares current inventory against your roster's total requirements to show exactly what's still needed.
- **Tailored UI Cards:** Distinct sections for Local Specialties, Normal Bosses, and Talent/Weapon Domains.
- **Crafting and surplus** — Check which shortfalls you can cover by crafting and which materials you have left after planned upgrades.

### 🎒 Authentic Inventory System
- **In-Game Sorting Logic:** Materials sorted with a custom index mapping to match their appearance order in the official client.
- **Rich UI Elements:** Dynamic rarity background gradients, CDN-sourced game assets, and a 3-column grid layout with nested navigation tabs.

### Progress, history and backups

| Feature | What to expect |
| --- | --- |
| Achievements | Track completion locally. HoYoLAB category summaries are distinct from individual completion records. |
| Activity History | Review changes and import, export or clear the local log separately. Older entries are pruned as storage limits are reached. |
| HoYoLAB | Sign in or use manual cookie entry for Real-Time Notes and game data. Review character and weapon matches before applying local changes. |
| Files | Review GOOD imports and use Toolkit JSON backups for roster, tracked weapons, inventory, achievements and selected settings. |
| Google Drive | Keep up to five rotating manual backups and one automatic backup in the app's hidden folder. Auto-Backup is optional. |

**Before restoring or switching devices** — Export your current data and Activity History separately. Google sign-in can restore a cloud backup when the roster, tracked weapons and inventory are empty, even if other progress exists. Auto-Backup responds to selected changes. Make a manual backup after achievement-only edits.

The planner saves progress in browser storage. Disconnecting an account leaves imported records and cloud backups intact. The [Privacy Policy](https://travelers-toolkit.vercel.app/privacy) explains session cookies, third-party requests and deletion controls. Keep credentials, account identifiers and backup files out of public issues.

### 🎨 Visual Identity
- **Immersive Theming:** Midnight Blue "Starry Night" aesthetic with glassmorphism UI elements and the official Genshin Impact font.
- **Asset-Rich Interfaces:** Custom SVG icons, CDN material images, and rarity color-coding across text and components.
- **Custom Interactive Elements:** Rich dropdowns, directional swipe-navigation modals, and dynamic tooltips.

### 🛠️ Developer Tooling
- **Database Builder:** Built-in Dev Mode for JSON data maintenance with dynamic material comboboxes and [HoYoLAB mapping maintenance](docs/hoyolab-mapping-maintenance.md).
- **Background Staging:** Stage unsaved local storage changes with one-click clear and raw Node script export.

---

## 🚀 Local Development Setup

Use a recent Node.js LTS release (22.12+ or 24) and npm. The frontend runs independently for local planning and build browsing.

```bash
git clone https://github.com/ItsCryp7iC/travelers-toolkit.git
cd travelers-toolkit
npm ci
npm run dev
```

### Optional sync backend

Vite proxies `/api` to port 8000. In a second terminal, start from the repository root and use Python 3.11+.

```bash
cd backend
python -m venv .venv
# PowerShell
.\.venv\Scripts\Activate.ps1
# macOS or Linux (use this instead)
source .venv/bin/activate
python -m pip install -r requirements.txt
python -c "from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())"
```

Copy [backend/.env.example](backend/.env.example) to `backend/.env`. Set `HOYOLAB_SESSION_KEY` to the generated key. For Google, generate a separate `GOOGLE_SESSION_KEY` and supply the client ID, client secret and registered redirect URI. Remove all four Google entries if unused. Keep secrets out of Git and frontend environment variables.

Run `python -m uvicorn main:app --reload` from `backend`. Use `http://localhost:5173` for the example origin and OAuth callback.

### Production configuration

Set `ENVIRONMENT=production` and `FRONTEND_ORIGINS` to your trusted HTTPS origin. Register `https://<your-frontend-domain>/api/google/auth/callback` as `GOOGLE_REDIRECT_URI` when using Google. Route `/api` to FastAPI. Configure both `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` to enable distributed HoYoLAB login rate limits.

### Checks and maintenance

Run these commands from the repository root.

```bash
npm run validate:hoyolab
npm run typecheck
npm run lint
npm run test:run -- --maxWorkers=2
npm run build
```

See [HoYoLAB mapping maintenance](docs/hoyolab-mapping-maintenance.md) before changing character or weapon mappings.

## 🤖 Acknowledgments

I built Traveler's Toolkit with help from **ChatGPT** by OpenAI and **Google Gemini**. I used both throughout development to plan the architecture, write and review code, debug issues, and draft documentation.

## 📄 License

The source code in this repository is licensed under the [MIT License](LICENSE).

The Character Builds page displays community recommendations from the **[Genshin Impact Helper Team](https://github.com/Genshin-Impact-Helper-Team/genshin-builds)**. Contributors retain copyright in their rankings, notes, and other editorial content. The MIT License does not cover this material. See [Third-party content and credits](THIRD_PARTY_CONTENT.md) before reusing the catalog.

Traveler's Toolkit is an unofficial, non-commercial fan project. HoYoverse does not sponsor or endorse it. Genshin Impact names, game data, icons, fonts and artwork belong to their respective rights holders and are excluded from the software license.
