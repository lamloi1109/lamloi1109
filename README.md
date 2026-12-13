## Hi, I'm Phuoc Loi 👋

**ERP/MES Developer — Manufacturing Systems** *(3+ years)*

🏭 Based in Vietnam, working at a battery manufacturing company — one foot in legacy enterprise systems (Genero 4GL, TIPTOP ERP), the other in shop-floor automation & self-hosted AI infrastructure.

🌐 **Portfolio (VI / EN / 繁中):** [lamloi1109.github.io/lamloi1109](https://lamloi1109.github.io/lamloi1109/) · 📄 **CV / Summary PDF (1-page A4):** [portfolio.pdf](https://lamloi1109.github.io/lamloi1109/portfolio.pdf)

---

### Featured systems

- **ERP-4GL** — TIPTOP ERP customization for 6 departments: 90+ Genero 4GL programs, Oracle `PL/SQL` and `Crystal Reports`, released through test → production (`Genero 4GL`, `Oracle`, `PL/SQL`, `Python`, `SQL*Loader`).
- **OEE-RT** — Event-driven real-time OEE dashboard (`Oracle CQN`, `PL/SQL`, `WinForms`, `SunnyUI`) replacing heavy polling with push notifications.
- **QR-TRACE** — Plant-wide QR traceability pipeline (`WinForms`, `PHP`, `MySQL`, `Pentaho ETL`, `Oracle`, `Crystal Reports`).
- **DCH-SPC & PLC-SPC** — Real-time discharge & acid-fill SPC stations reading directly from machines/PLCs (`Modbus TCP`, `OPC DA`, `SQLite`, `C#`).
- **LI-TRACE** — Lithium cell traceability with automated `Serial/RS-232` IR/OCV grading synced across 7 scan stations on ERP.
- **HR-EVAL, TV-DASH & SOLAR** — Internal HR evaluation workflow (`Next.js 14`, `PHP`), shared plant TV dashboard, and solar monitoring web app.
- **AI-RAG** — Department-scoped internal AI knowledge assistant running 100% on-premise (`vLLM`, `LightRAG`, `Open WebUI`, `MinIO`, `Pentaho`).

*(Company names, internal IPs, source code, and production data are anonymized across all public descriptions and mockups.)*

---

### Tech stack

- **Enterprise & Data:** `Genero 4GL` · `TIPTOP ERP` · `Oracle` · `PL/SQL` · `MySQL` · `SQL Server` · `Pentaho ETL` · `Crystal Reports`
- **Shop-floor & Desktop:** `C#` · `VB.NET` · `WinForms` · `SQLite` · `Modbus TCP` · `OPC DA` · `Serial/RS-232` · `Android`
- **Web & AI:** `Next.js` · `React` · `TypeScript` · `PHP` · `Python` · `LightRAG` · `vLLM` · `Docker` · `Astro` · `Tailwind CSS`

---

### Connect

- 💼 [LinkedIn](https://www.linkedin.com/in/phuoc-loi-lam-ab105b3b7/)
- ✉️ [phuocloi1109.work@gmail.com](mailto:phuocloi1109.work@gmail.com)
- 🌏 Vietnam · UTC+7 · Vietnamese (native) · English (basic, reads technical docs) · Chinese (studying for HSK 2)

---

<details>
<summary><strong>Portfolio source documentation (Astro + Tailwind, VI/EN/ZH, 1-page PDF & CI)</strong></summary>

Static portfolio built with Astro + Tailwind CSS, supporting 3 languages (**VI** default `/` · **EN** `/en/` · **ZH-Hant-TW** `/zh/`), deployed to GitHub Pages under base path `/lamloi1109`.

#### Commands
```bash
npm install
npm run dev        # http://localhost:4321/lamloi1109/
npm run build      # → dist/
npm run pdf        # after build → public/portfolio.pdf (1-page A4 VI from /print/; uses installed Edge/Chrome, override via BROWSER_CHANNEL or CHROME_PATH)
npm test           # build + smoke checks (routes/i18n/links/anonymization/strict placeholders), Playwright E2E UI tests, and 1-page A4 PDF verification
```
`public/portfolio.pdf` is committed in the repo; run `npm run build` then `npm run pdf` and commit again whenever content changes.

#### Content structure
- Personal profile: `src/data/profile.ts` (`vi` / `en` / `zh`).
- Featured projects (`10`): `src/content/projects/*.yaml` — every localized field and architecture layer requires `vi`, `en`, and `zh` (schema in `src/content.config.ts`).
- Other work areas (`4` groups): `src/data/groups.ts` (`vi` / `en` / `zh`).
- Static UI strings & base URL helpers: `src/i18n/ui.ts`.
- Auto-aggregated skills from project `tags` + `stack` and group `tags`: `src/i18n/data.ts`.
- 1-page A4 Vietnamese print summary: `src/pages/print.astro` → exported by `scripts/export-pdf.mjs`.

#### CI / Deploy (GitHub Pages)
`.github/workflows/deploy.yml` runs `npm ci`, `npm run build`, and `npm test` as a release gate before uploading `dist/` to GitHub Pages.

#### Anonymization rules
Never commit company/customer names, internal IPs, internal table names/change markers, workstation paths, or real screenshots/data. Mockups in `src/components/Mockup.astro` use deterministic fake data.

</details>
