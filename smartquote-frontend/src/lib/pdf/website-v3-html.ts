// src/lib/pdf/website-v3-html.ts
// HTML generator for the "Strona internetowa v3" offer template.
// Pure function — no side effects, no imports of React/server utilities.

import { buildHtmlDocument, escapeHtml as esc, safeImageSrc } from './html-shell'
import { checkIcon, xIcon } from './icons'
import { sectionNumber, withPageBreakAfter } from './section-layout'
import { formatDate, resolveValidUntil } from './document-date'
import { amountText, formatMoney, resolvePriceBreakdown, vatLabel, PRICE_ON_REQUEST } from './money'
import { externalHref, filledOr, websiteLabel } from './offer-summary'
import { buildDefaultWebsiteV3Blocks, mergeWebsiteV3WithDefaults, type WebsiteV3Blocks, type WebsiteV3SectionKey } from './website-v3-blocks'

const DEFAULTS = buildDefaultWebsiteV3Blocks()
const SAMPLE_PROJECT_NAME = DEFAULTS.portfolio.items[0].name
const SAMPLE_QUOTES = new Set(DEFAULTS.testimonials.items.map(t => t.quote))

// ── Offer data interface ──────────────────────────────────────────────────────

export interface WebsiteV3OfferData {
    number: string
    title: string
    totalNet?: number
    totalGross: number
    currency: string
    paymentDays: number
    createdAt: string
    validUntil?: string | null
    client: { name: string; company: string | null }
    user: {
        name: string | null
        email: string
        companyInfo: {
            name: string | null
            website: string | null
            logo: string | null
            logoLight?: string | null
            logoDark?: string | null
            phone: string | null
            email: string | null
        } | null
    }
    blocks?: unknown
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function ph(text: string): string {
    return `<span style="font-weight:600;white-space:nowrap;">${esc(text)}</span>`
}

function companyMark(name: string | null | undefined, size: number): string {
    if (!name) return ''
    return `<div style="display:flex;align-items:center;justify-content:center;width:${size}px;height:${size}px;border:1.5px solid rgba(255,255,255,0.3);border-radius:12px;font-weight:800;font-size:13px;letter-spacing:0.05em;background:rgba(255,255,255,0.06);">${esc(name.slice(0, 3).toUpperCase())}</div>`
}

function secNum(n: string): string {
    return `<div style="position:absolute;top:24px;right:40px;font-size:120px;font-weight:800;line-height:1;color:#7C3AED;opacity:0.04;pointer-events:none;">${n}</div>`
}

function editorWrap(key: string, html: string, label: string, editorMode: boolean): string {
    if (!editorMode) return html
    return `<div
        data-sq-block="${esc(key)}"
        style="position:relative;cursor:pointer;outline:2px solid transparent;outline-offset:2px;border-radius:4px;transition:outline 0.15s;"
        onmouseenter="this.style.outline='2px solid #7C3AED'"
        onmouseleave="this.style.outline='2px solid transparent'"
        onclick="window.parent.postMessage({type:'sq:editBlock',blockKey:'${esc(key)}'},'*')"
        title="Edytuj: ${esc(label)}"
    >${html}<div style="position:absolute;top:8px;right:8px;padding:3px 10px;border-radius:999px;background:#7C3AED;color:#fff;font-size:11px;font-weight:700;pointer-events:none;opacity:0;transition:opacity 0.15s;" class="sq-edit-hint">✏ ${esc(label)}</div></div>
    <style>.sq-edit-hint{opacity:0!important;}[data-sq-block]:hover .sq-edit-hint{opacity:1!important;}</style>`
}

// ── CSS ───────────────────────────────────────────────────────────────────────

function buildCss(zoom: number): string {
    return `
*,*::before,*::after{box-sizing:border-box;}
html,body{margin:0;padding:0;}
body{font-family:'Outfit',system-ui,sans-serif;color:#0F172A;background:#fff;-webkit-font-smoothing:antialiased;}
:root{
  --primary:#0F172A;--violet:#7C3AED;--cyan:#06B6D4;
  --grad:linear-gradient(135deg,#7C3AED 0%,#06B6D4 100%);
  --bg:#FFFFFF;--bg-alt:#F8FAFC;--text:#0F172A;--muted:#64748B;
}
a{color:inherit;text-decoration:none;}
.pkg-badge{white-space:nowrap;}
.gradient-text{background:var(--grad);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;color:transparent;}
${zoom !== 1 ? `body{zoom:${zoom};}` : ''}
@media (max-width:768px){
  .grid-2,.grid-3,.pkg-grid,.stepper,.port-card,.about-layout{grid-template-columns:1fr !important;flex-direction:column !important;}
  .pay-steps{flex-direction:column !important;align-items:center !important;gap:20px !important;}
  .pay-line{display:none !important;}
  .stepper-line{display:none !important;}
  .port-thumb{height:160px !important;}
  .cover-h1{font-size:44px !important;}
  .sec-num{font-size:72px !important;}
}
@media print{
  *{-webkit-print-color-adjust:exact !important;print-color-adjust:exact !important;}
  section{max-width:100% !important;overflow:visible !important;padding:44px !important;}
  section > div{max-width:100% !important;}
  .grid-2{gap:20px !important;}
  .grid-3,.pkg-grid{gap:16px !important;}
  .pkg-card{padding:24px 18px !important;transform:none !important;}
  .pkg-price{font-size:26px !important;}
  .port-card{grid-template-columns:200px minmax(0,1fr) !important;}
  .port-thumb{min-height:150px !important;}
  .stepper{gap:8px !important;}
  .step-label{font-size:13px !important;}
  .step-text{font-size:11.5px !important;}
  table{width:100% !important;table-layout:fixed !important;}
  td,th{overflow-wrap:anywhere !important;}
  /* Cap large headings so stress-length text does not consume a full page */
  section h2{font-size:26px !important;line-height:1.35 !important;margin-bottom:22px !important;}
  .price-total{break-before:avoid-page;}
  .v3-cta{padding:0 !important;}
  .v3-cta-body{box-sizing:border-box;min-height:100vh;padding:56px 44px;display:flex;flex-direction:column;align-items:center;justify-content:center;}
  .v3-cta-contact{align-self:stretch;}
  .v3-cover{padding:0 !important;min-height:1122px !important;max-height:1122px !important;overflow:hidden !important;}
  .v3-cover-inner{padding:28px 42px 34px !important;}
  .v3-cover-hero{padding-top:44px !important;}
  .v3-cover-hero-badge{margin-bottom:18px !important;}
  .v3-cover .cover-h1{font-size:48px !important;line-height:1.05 !important;overflow-wrap:anywhere !important;}
  .v3-cover-client{margin-top:20px !important;}
  .v3-cover-browser{margin-top:28px !important;}
  .v3-cover-browser-body{height:220px !important;}
  .v3-cover-pills{margin-top:24px !important;}
  .v3-cover-validity{margin-top:14px !important;}
  .pagebreak{break-before:page;page-break-before:always;}
  @page{size:A4;margin:10mm 0;}
}
`
}

// ── Section renderers ─────────────────────────────────────────────────────────

function renderCover(data: WebsiteV3OfferData, blocks: WebsiteV3Blocks, editorMode: boolean): string {
    const c = blocks.cover
    const ci = data.user.companyInfo
    const clientName = data.client.company || data.client.name || 'NAZWA FIRMY'
    const logo = safeImageSrc(ci?.logoDark || ci?.logoLight || ci?.logo)
    const logoHtml = logo
        ? `<img src="${logo}" alt="logo" style="max-width:72px;max-height:52px;object-fit:contain;" />`
        : companyMark(ci?.name, 48)
    const website = ci?.website ?? ''
    const offerDate = formatDate(data.createdAt)
    const validUntil = formatDate(resolveValidUntil(data, c.validityDays))

    const pills = c.promisePills.map((p) =>
        `<div style="display:flex;align-items:center;gap:9px;padding:11px 22px;border-radius:999px;background:rgba(255,255,255,0.08);border:1px solid rgba(255,255,255,0.16);font-size:14px;font-weight:500;"><span style="color:var(--cyan);">✦</span> ${esc(p)}</div>`
    ).join('')

    const inner = `
<section class="pdf-full-bleed v3-cover" style="position:relative;padding:0;background:#0F172A;color:#fff;overflow:hidden;">
  <div style="position:absolute;inset:0;background:radial-gradient(60% 55% at 18% 12%,rgba(124,58,237,0.55) 0%,rgba(124,58,237,0) 60%),radial-gradient(55% 60% at 88% 92%,rgba(6,182,212,0.45) 0%,rgba(6,182,212,0) 60%);"></div>
  <div style="position:absolute;inset:0;background-image:linear-gradient(rgba(255,255,255,0.04) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,0.04) 1px,transparent 1px);background-size:48px 48px;"></div>
  <div class="v3-cover-inner" style="position:relative;z-index:2;padding:32px 48px 72px;">
    <nav style="display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap;">
      <div style="display:flex;align-items:center;gap:14px;">
        ${logoHtml}
        ${website ? `<a href="${externalHref(website)}" style="font-size:15px;font-weight:600;color:rgba(255,255,255,0.85);border-bottom:1px solid rgba(255,255,255,0.25);padding-bottom:1px;">${esc(websiteLabel(website))}</a>` : `<span style="font-size:15px;font-weight:600;color:rgba(255,255,255,0.7);">${esc(ci?.name ?? '')}</span>`}
      </div>
      <div style="display:flex;align-items:center;gap:10px;padding:9px 18px;border-radius:999px;background:rgba(255,255,255,0.12);border:1px solid rgba(255,255,255,0.18);font-size:13px;font-weight:500;letter-spacing:0.02em;">
        <span style="opacity:0.7;">Oferta nr</span><span style="font-weight:700;">${ph(data.number)}</span>
        <span style="opacity:0.35;">·</span>
        <span style="opacity:0.7;">${ph(offerDate)}</span>
      </div>
    </nav>
    <div class="v3-cover-hero" style="text-align:center;padding:88px 0 0;">
      <div class="v3-cover-hero-badge" style="display:inline-flex;align-items:center;gap:8px;padding:7px 16px;border-radius:999px;background:rgba(255,255,255,0.08);border:1px solid rgba(255,255,255,0.16);font-size:12px;font-weight:600;letter-spacing:0.18em;text-transform:uppercase;color:rgba(255,255,255,0.75);margin-bottom:28px;">✦ ${esc(c.badgeLabel)}</div>
      <h1 class="cover-h1" style="margin:0;font-weight:300;font-size:72px;line-height:1.04;letter-spacing:-0.02em;">
        ${esc(c.subtitle)}<br>
        <span class="gradient-text" style="font-weight:800;">${esc(data.title || 'STRONA INTERNETOWA')}</span>
      </h1>
      <p class="v3-cover-client" style="margin:32px 0 0;font-size:13px;font-weight:600;letter-spacing:0.28em;text-transform:uppercase;color:rgba(255,255,255,0.6);">
        Przygotowana dla: ${ph(clientName)}
      </p>
    </div>
    <div class="v3-cover-browser" style="max-width:760px;margin:56px auto 0;border-radius:16px;overflow:hidden;border:1px solid rgba(255,255,255,0.14);box-shadow:0 30px 80px rgba(0,0,0,0.45),0 0 60px rgba(124,58,237,0.25);">
      <div style="display:flex;align-items:center;gap:14px;padding:13px 18px;background:rgba(255,255,255,0.07);border-bottom:1px solid rgba(255,255,255,0.1);">
        <div style="display:flex;gap:8px;">
          <span style="width:12px;height:12px;border-radius:50%;background:#ff5f57;"></span>
          <span style="width:12px;height:12px;border-radius:50%;background:#febc2e;"></span>
          <span style="width:12px;height:12px;border-radius:50%;background:#28c840;"></span>
        </div>
        <div style="flex:1;display:flex;align-items:center;gap:8px;padding:7px 14px;border-radius:7px;background:rgba(0,0,0,0.25);font-size:12px;color:rgba(255,255,255,0.55);">
          <span style="color:var(--cyan);">🔒</span> www.twoja-nowa-strona.pl
        </div>
      </div>
      <div class="v3-cover-browser-body" style="height:280px;background:linear-gradient(135deg,#1e1b4b 0%,#0F172A 45%,#0c4a6e 100%);position:relative;overflow:hidden;">
        <div style="position:absolute;inset:0;background:radial-gradient(40% 60% at 25% 20%,rgba(124,58,237,0.6),transparent 60%),radial-gradient(45% 55% at 80% 85%,rgba(6,182,212,0.55),transparent 60%);"></div>
        <div style="position:absolute;top:24px;left:40px;right:40px;">
          <div style="width:42%;height:18px;border-radius:6px;background:rgba(255,255,255,0.85);"></div>
          <div style="width:64%;height:18px;border-radius:6px;background:rgba(255,255,255,0.55);margin-top:12px;"></div>
          <div style="width:120px;height:38px;border-radius:8px;background:var(--grad);margin-top:16px;"></div>
        </div>
        <div style="position:absolute;bottom:24px;left:40px;right:40px;display:flex;gap:16px;">
          <div style="flex:1;height:64px;border-radius:12px;background:rgba(255,255,255,0.1);border:1px solid rgba(255,255,255,0.14);"></div>
          <div style="flex:1;height:64px;border-radius:12px;background:rgba(255,255,255,0.1);border:1px solid rgba(255,255,255,0.14);"></div>
          <div style="flex:1;height:64px;border-radius:12px;background:rgba(255,255,255,0.1);border:1px solid rgba(255,255,255,0.14);"></div>
        </div>
      </div>
    </div>
    <div class="v3-cover-pills" style="display:flex;flex-wrap:wrap;justify-content:center;gap:14px;margin-top:48px;">
      ${pills}
    </div>
    <div class="v3-cover-validity" style="text-align:center;margin-top:24px;font-size:12px;color:rgba(255,255,255,0.45);">
      Oferta ważna do: ${ph(validUntil)} · Termin realizacji: ${ph(String(c.deadlineDays))} dni roboczych
    </div>
  </div>
</section>`
    return editorWrap('cover', inner, 'Okładka', editorMode)
}

function renderNeeds(blocks: WebsiteV3Blocks, editorMode: boolean, num: number): string {
    const b = blocks.needs
    const challengeItems = b.challengeItems.map((i) =>
        `<div style="display:flex;gap:12px;font-size:16px;line-height:1.55;"><span style="color:var(--violet);flex-shrink:0;">●</span><span>${esc(i)}</span></div>`
    ).join('')
    const responseItems = b.responseItems.map((i) =>
        `<div style="display:flex;gap:12px;font-size:16px;line-height:1.55;"><span style="color:var(--cyan);flex-shrink:0;">✦</span><span>${esc(i)}</span></div>`
    ).join('')
    const inner = `
<section style="position:relative;padding:96px 48px;background:#fff;overflow:hidden;">
  ${secNum(sectionNumber(num))}
  <div style="max-width:1040px;margin:0 auto;position:relative;z-index:1;">
    <div class="sec-eyebrow" style="font-size:13px;font-weight:600;letter-spacing:0.18em;text-transform:uppercase;color:var(--violet);">Wstęp</div>
    <h2 style="margin:12px 0 36px;font-size:40px;font-weight:700;letter-spacing:-0.02em;">${esc(b.title)}</h2>
    <p style="font-size:24px;line-height:1.5;font-weight:400;color:var(--violet);max-width:880px;margin:0 0 48px;">
      ${esc(b.intro)}
    </p>
    <div class="grid-2" style="display:grid;grid-template-columns:1fr 1fr;gap:28px;">
      <div style="padding:32px;border-radius:16px;background:var(--bg-alt);border-left:4px solid var(--violet);">
        <h3 style="margin:0 0 18px;font-size:20px;font-weight:700;">${esc(b.challengeTitle)}</h3>
        <div style="display:flex;flex-direction:column;gap:14px;">${challengeItems}</div>
      </div>
      <div style="padding:32px;border-radius:16px;background:var(--bg-alt);border-left:4px solid var(--cyan);">
        <h3 style="margin:0 0 18px;font-size:20px;font-weight:700;">${esc(b.responseTitle)}</h3>
        <div style="display:flex;flex-direction:column;gap:14px;">${responseItems}</div>
      </div>
    </div>
  </div>
</section>`
    return editorWrap('needs', inner, 'Rozumienie potrzeb', editorMode)
}

function renderPackages(data: WebsiteV3OfferData, blocks: WebsiteV3Blocks, editorMode: boolean, num: number): string {
    const b = blocks.packages
    const cards = b.packages.map((pkg) => {
        const features = pkg.features.map((f) =>
            f.included
                ? `<div style="display:flex;gap:10px;align-items:center;">${checkIcon(pkg.highlighted ? '#22d3ee' : '#16a34a')} ${esc(f.label)}</div>`
                : `<div style="display:flex;gap:10px;align-items:center;color:${pkg.highlighted ? 'rgba(255,255,255,0.4)' : '#94A3B8'};">${xIcon(pkg.highlighted ? 'rgba(255,255,255,0.4)' : '#94A3B8')} ${esc(f.label)}</div>`
        ).join('')
        const price = amountText(pkg.price, data.currency)
        const netLabel = /\d/.test(price) ? 'netto' : ''
        if (pkg.highlighted) {
            return `
<div class="pkg-card" style="display:flex;flex-direction:column;padding:34px 28px;border-radius:16px;background:#0F172A;color:#fff;position:relative;box-shadow:0 0 40px rgba(124,58,237,0.4);transform:translateY(-12px);">
  <div class="pkg-badge" style="position:absolute;top:-14px;left:50%;transform:translateX(-50%);padding:7px 18px;border-radius:999px;background:var(--violet);font-size:11.5px;font-weight:700;letter-spacing:0.1em;box-shadow:0 6px 18px rgba(124,58,237,0.5);">★ NAJPOPULARNIEJSZY</div>
  <div style="font-size:13px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:var(--cyan);margin-top:6px;">${esc(pkg.name)}</div>
  <div class="pkg-price" style="margin:14px 0 4px;font-size:36px;font-weight:800;letter-spacing:-0.02em;color:var(--cyan);">${esc(price)} <span style="font-size:16px;font-weight:600;color:rgba(255,255,255,0.6);">${netLabel}</span></div>
  <div style="font-size:14px;color:rgba(255,255,255,0.6);">${esc(pkg.tagline)}</div>
  <div style="height:1px;background:rgba(255,255,255,0.12);margin:24px 0;"></div>
  <div style="display:flex;flex-direction:column;gap:13px;flex:1;font-size:14.5px;line-height:1.4;">${features}</div>
  <div style="display:block;text-align:center;margin-top:26px;padding:14px;border-radius:8px;background:var(--grad);color:#fff;font-weight:700;font-size:15px;box-shadow:0 8px 24px rgba(124,58,237,0.4);">${esc(pkg.ctaLabel)}</div>
</div>`
        }
        return `
<div class="pkg-card" style="display:flex;flex-direction:column;padding:34px 28px;border-radius:16px;background:#fff;border:1px solid #E2E8F0;box-shadow:0 4px 18px rgba(15,23,42,0.05);">
  <div style="font-size:13px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:var(--muted);">${esc(pkg.name)}</div>
  <div class="pkg-price" style="margin:14px 0 4px;font-size:36px;font-weight:800;color:var(--violet);letter-spacing:-0.02em;">${esc(price)} <span style="font-size:16px;font-weight:600;color:var(--muted);">${netLabel}</span></div>
  <div style="font-size:14px;color:var(--muted);">${esc(pkg.tagline)}</div>
  <div style="height:1px;background:#E2E8F0;margin:24px 0;"></div>
  <div style="display:flex;flex-direction:column;gap:13px;flex:1;font-size:14.5px;line-height:1.4;">${features}</div>
  <div style="display:block;text-align:center;margin-top:26px;padding:14px;border-radius:8px;border:1.5px solid var(--violet);color:var(--violet);font-weight:700;font-size:15px;">${esc(pkg.ctaLabel)}</div>
</div>`
    }).join('')
    const inner = `
<section style="position:relative;padding:96px 48px;background:var(--bg-alt);overflow:hidden;">
  ${secNum(sectionNumber(num))}
  <div style="max-width:1160px;margin:0 auto;position:relative;z-index:1;">
    <div style="text-align:center;margin-bottom:48px;">
      <div class="sec-eyebrow" style="font-size:13px;font-weight:600;letter-spacing:0.18em;text-transform:uppercase;color:var(--violet);">${esc(b.subtitle)}</div>
      <h2 style="margin:12px 0 0;font-size:40px;font-weight:700;letter-spacing:-0.02em;">${esc(b.title)}</h2>
    </div>
    <div class="pkg-grid" style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:24px;align-items:stretch;">${cards}</div>
  </div>
</section>`
    return editorWrap('packages', inner, 'Pakiety', editorMode)
}

function renderProcess(blocks: WebsiteV3Blocks, editorMode: boolean, num: number): string {
    const b = blocks.process
    const steps = b.steps.map((s, i) => `
<div style="flex:1;text-align:center;display:flex;flex-direction:column;align-items:center;gap:10px;">
  <div style="width:54px;height:54px;border-radius:50%;background:var(--grad);display:flex;align-items:center;justify-content:center;color:#fff;font-weight:800;font-size:18px;box-shadow:0 8px 20px rgba(124,58,237,0.3);">${i + 1}</div>
  <div class="step-label" style="font-weight:700;font-size:16px;">${esc(s.label)}</div>
  <div style="font-size:12.5px;font-weight:600;color:var(--violet);">${esc(s.duration)}</div>
  <div class="step-text" style="font-size:13px;color:var(--muted);line-height:1.5;max-width:160px;">${esc(s.description)}</div>
</div>`).join('')
    const inner = `
<section style="position:relative;padding:96px 48px;background:var(--bg-alt);overflow:hidden;">
  <div style="position:absolute;top:36px;left:40px;font-size:200px;font-weight:800;line-height:1;color:var(--violet);opacity:0.05;pointer-events:none;">${sectionNumber(num)}</div>
  <div style="max-width:1160px;margin:0 auto;position:relative;z-index:1;">
    <div class="pdf-keep">
    <div style="text-align:center;margin-bottom:56px;">
      <div class="sec-eyebrow" style="font-size:13px;font-weight:600;letter-spacing:0.18em;text-transform:uppercase;color:var(--violet);">Jak pracuję</div>
      <h2 style="margin:12px 0 0;font-size:40px;font-weight:700;letter-spacing:-0.02em;">${esc(b.title)}</h2>
    </div>
    <div style="position:relative;">
      <div class="stepper-line" style="position:absolute;top:26px;left:8%;right:8%;height:3px;background:var(--grad);border-radius:3px;z-index:0;"></div>
      <div class="stepper" style="display:flex;justify-content:space-between;gap:14px;position:relative;z-index:1;">${steps}</div>
    </div>
    </div>
    <div class="pdf-keep" style="margin-top:48px;padding:20px 26px;border-radius:12px;background:rgba(124,58,237,0.08);border-left:4px solid var(--violet);font-size:16px;font-weight:500;">
      ℹ️ <strong>${esc(b.timelineNote)}</strong>
    </div>
  </div>
</section>`
    return editorWrap('process', inner, 'Proces realizacji', editorMode)
}

function renderScope(blocks: WebsiteV3Blocks, editorMode: boolean, num: number): string {
    const b = blocks.scope
    const OPTIONAL_BADGE = `<span style="display:inline-block;padding:1px 8px;margin-left:4px;border-radius:999px;border:1px solid var(--cyan);color:var(--cyan);font-size:10.5px;font-weight:700;letter-spacing:0.05em;vertical-align:middle;">OPCJONALNIE</span>`
    const half = Math.ceil(b.categories.length / 2)
    const left = b.categories.slice(0, half)
    const right = b.categories.slice(half)

    function renderCat(cats: typeof b.categories) {
        return cats.map((cat) => {
            const items = cat.items.map((item) => `
<div style="display:flex;gap:12px;">
  <span style="flex-shrink:0; margin-top:2px;">${checkIcon('var(--violet)')}</span>
  <div>
    <div style="font-weight:600;">${esc(item.label)}${item.optional ? OPTIONAL_BADGE : ''}</div>
    ${item.description ? `<div style="font-size:13.5px;color:var(--muted);">${esc(item.description)}</div>` : ''}
  </div>
</div>`).join('')
            return `
<div>
  <h3 style="margin:0 0 16px;font-size:15px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:var(--violet);">${esc(cat.title)}</h3>
  <div style="display:flex;flex-direction:column;gap:14px;">${items}</div>
</div>`
        }).join('')
    }

    const inner = `
<section style="position:relative;padding:96px 48px;background:#fff;overflow:hidden;">
  ${secNum(sectionNumber(num))}
  <div style="max-width:1100px;margin:0 auto;position:relative;z-index:1;">
    <div class="sec-eyebrow" style="font-size:13px;font-weight:600;letter-spacing:0.18em;text-transform:uppercase;color:var(--violet);">Co dokładnie dostajesz</div>
    <h2 style="margin:12px 0 44px;font-size:40px;font-weight:700;letter-spacing:-0.02em;">${esc(b.title)}</h2>
    <div class="grid-2" style="display:grid;grid-template-columns:1fr 1fr;gap:44px;">
      <div style="display:flex;flex-direction:column;gap:30px;">${renderCat(left)}</div>
      <div style="display:flex;flex-direction:column;gap:30px;">${renderCat(right)}</div>
    </div>
  </div>
</section>`
    return editorWrap('scope', inner, 'Zakres prac', editorMode)
}

function renderTimeline(blocks: WebsiteV3Blocks, editorMode: boolean, num: number): string {
    const b = blocks.timeline
    const headerCols = b.columnLabels.map((l) =>
        `<th style="padding:14px 8px;font-weight:600;color:var(--muted);border-bottom:1px solid #E2E8F0;">${esc(l)}</th>`
    ).join('')
    const rows = b.rows.map((r) => {
        const cells = r.fills.map((fill) => {
            const bg = fill === 1 ? 'var(--violet)' : fill === 0.5 ? 'rgba(124,58,237,0.35)' : 'transparent'
            return `<td style="padding:10px 8px;border-bottom:1px solid #F1F5F9;">${fill > 0 ? `<div style="height:18px;border-radius:5px;background:${bg};"></div>` : ''}</td>`
        }).join('')
        return `<tr><td style="padding:14px 18px;font-weight:600;border-bottom:1px solid #F1F5F9;">${esc(r.label)}</td>${cells}</tr>`
    }).join('')
    const dateNote = b.estimatedCompletion
        ? `<p style="margin:28px 0 0;font-size:18px;font-weight:600;">📅 Szacowany termin uruchomienia: ${esc(b.estimatedCompletion)}</p>`
        : ''
    const inner = `
<section style="position:relative;padding:96px 48px;background:var(--bg-alt);overflow:hidden;">
  ${secNum(sectionNumber(num))}
  <div style="max-width:1060px;margin:0 auto;position:relative;z-index:1;">
    <div class="sec-eyebrow" style="font-size:13px;font-weight:600;letter-spacing:0.18em;text-transform:uppercase;color:var(--violet);">Oś czasu</div>
    <h2 style="margin:12px 0 40px;font-size:40px;font-weight:700;letter-spacing:-0.02em;">${esc(b.title)}</h2>
    <div class="pdf-keep" style="background:#fff;border-radius:16px;border:1px solid #E2E8F0;overflow:hidden;box-shadow:0 4px 18px rgba(15,23,42,0.05);">
      <table style="width:100%;border-collapse:collapse;font-size:14px;">
        <thead><tr style="background:var(--bg-alt);">
          <th style="text-align:left;padding:14px 18px;font-weight:700;color:var(--text);border-bottom:1px solid #E2E8F0;">Etap</th>
          ${headerCols}
        </tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
    ${dateNote}
  </div>
</section>`
    return editorWrap('timeline', inner, 'Harmonogram', editorMode)
}

function renderPricing(data: WebsiteV3OfferData, blocks: WebsiteV3Blocks, editorMode: boolean, num: number): string {
    const b = blocks.pricing
    const mainItems = b.items.filter((i) => !i.isExtra).map((i) => `
<tr>
  <td style="padding:15px 20px;font-weight:600;border-bottom:1px solid #F1F5F9;">${esc(i.label)}</td>
  <td style="padding:15px 20px;color:var(--muted);border-bottom:1px solid #F1F5F9;">${esc(i.details)}</td>
  <td style="padding:15px 20px;text-align:right;font-weight:600;border-bottom:1px solid #F1F5F9;white-space:nowrap;">${esc(amountText(i.price, data.currency))}</td>
</tr>`).join('')
    const extraItems = b.items.filter((i) => i.isExtra).map((i) => `
<tr>
  <td style="padding:15px 20px;border-bottom:1px solid #F1F5F9;">${esc(i.label)}</td>
  <td style="padding:15px 20px;color:var(--muted);border-bottom:1px solid #F1F5F9;">${esc(i.details)}</td>
  <td style="padding:15px 20px;text-align:right;border-bottom:1px solid #F1F5F9;white-space:nowrap;">${esc(amountText(i.price, data.currency))}</td>
</tr>`).join('')

    const price = resolvePriceBreakdown({ ...data, priceOverride: b.priceOverride, priceType: 'gross' })
    const total = (amount: number) => formatMoney(amount, data.currency)

    const paymentSteps = b.paymentSteps.map((s) => `
<div class="pdf-keep" style="flex:1;display:flex;flex-direction:column;align-items:center;text-align:center;position:relative;">
  <div style="width:44px;height:44px;border-radius:50%;background:var(--grad);display:flex;align-items:center;justify-content:center;color:#fff;font-weight:800;font-size:15px;z-index:1;">${s.percent}%</div>
  <div style="font-weight:600;margin-top:12px;">${esc(s.label)}</div>
  <div style="font-size:13px;color:var(--muted);">${esc(s.description)}</div>
</div>`).join('<div class="pay-line" style="flex:0 0 80px;height:3px;background:var(--grad);margin-top:21px;border-radius:3px;"></div>')

    const inner = `
<section style="position:relative;padding:96px 48px;background:#fff;overflow:hidden;">
  ${secNum(sectionNumber(num))}
  <div style="max-width:1040px;margin:0 auto;position:relative;z-index:1;">
    <div class="sec-eyebrow" style="font-size:13px;font-weight:600;letter-spacing:0.18em;text-transform:uppercase;color:var(--violet);">Inwestycja</div>
    <h2 style="margin:12px 0 40px;font-size:40px;font-weight:700;letter-spacing:-0.02em;">${esc(b.title)}</h2>
    <div style="border-radius:16px;overflow:hidden;border:1px solid #E2E8F0;box-shadow:0 8px 32px rgba(124,58,237,0.1);">
      <table style="width:100%;border-collapse:collapse;font-size:15px;">
        <thead><tr style="background:var(--grad);color:#fff;">
          <th style="text-align:left;padding:16px 20px;font-weight:700;">Pozycja</th>
          <th style="text-align:left;padding:16px 20px;font-weight:700;">Szczegóły</th>
          <th style="text-align:right;padding:16px 20px;font-weight:700;white-space:nowrap;">Cena netto</th>
        </tr></thead>
        <tbody>
          ${mainItems}
          ${extraItems ? `<tr style="background:var(--bg-alt);">
            <td colspan="3" style="padding:12px 20px;font-size:12.5px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:var(--muted);">Opcje dodatkowe</td>
          </tr>
          ${extraItems}` : ''}
          ${price ? `<tr style="background:var(--bg-alt);">
            <td colspan="2" style="padding:13px 20px;text-align:right;font-weight:600;color:var(--muted);">Netto</td>
            <td style="padding:13px 20px;text-align:right;font-weight:700;white-space:nowrap;">${total(price.net)}</td>
          </tr>
          <tr class="price-total" style="background:var(--bg-alt);">
            <td colspan="2" style="padding:13px 20px;text-align:right;font-weight:600;color:var(--muted);">${vatLabel(price.vatRate)}</td>
            <td style="padding:13px 20px;text-align:right;font-weight:700;white-space:nowrap;">${total(price.vat)}</td>
          </tr>` : ''}
          <tr class="price-total" style="background:#0F172A;color:#fff;">
            <td colspan="2" style="padding:20px;text-align:right;font-weight:700;font-size:18px;">Brutto do zapłaty</td>
            <td style="padding:20px;text-align:right;font-weight:800;font-size:26px;white-space:nowrap;color:var(--cyan);">${price ? total(price.gross) : PRICE_ON_REQUEST}</td>
          </tr>
        </tbody>
      </table>
    </div>
    <div class="pdf-keep" style="margin-top:40px;padding:30px;border-radius:16px;background:var(--bg-alt);border:1px solid #E2E8F0;">
      <div style="font-size:15px;font-weight:700;margin-bottom:24px;">Harmonogram płatności</div>
      <div class="pay-steps" style="display:flex;align-items:flex-start;gap:0;">${paymentSteps}</div>
    </div>
  </div>
</section>`
    return editorWrap('pricing', inner, 'Wycena', editorMode)
}

function renderPortfolio(blocks: WebsiteV3Blocks, editorMode: boolean, num: number): string {
    const b = blocks.portfolio
    const THUMB_GRADIENTS: Record<string, string> = {
        violet: 'linear-gradient(135deg,#7C3AED,#a855f7)',
        cyan: 'linear-gradient(135deg,#06B6D4,#0ea5e9)',
        dark: 'linear-gradient(135deg,#0F172A,#334155)',
    }
    const projects = b.items.filter(item => editorMode || filledOr(item.name, SAMPLE_PROJECT_NAME))
    const portfolioHref = externalHref(b.portfolioUrl)
    if (!projects.length && !portfolioHref) return ''

    const cards = projects.map((item) => {
        const grad = THUMB_GRADIENTS[item.thumbColor] ?? THUMB_GRADIENTS.violet
        return `
<div class="port-card" style="display:grid;grid-template-columns:300px 1fr;gap:0;border-radius:16px;overflow:hidden;background:#fff;border:1px solid #E2E8F0;box-shadow:0 4px 18px rgba(15,23,42,0.05);">
  <div class="port-thumb" style="background:${grad};position:relative;min-height:200px;">
    <div style="position:absolute;inset:0;background:radial-gradient(50% 50% at 70% 30%,rgba(255,255,255,0.25),transparent);"></div>
    <div style="position:absolute;top:24px;left:24px;right:24px;height:14px;border-radius:4px;background:rgba(255,255,255,0.85);"></div>
    <div style="position:absolute;top:48px;left:24px;width:60%;height:14px;border-radius:4px;background:rgba(255,255,255,0.5);"></div>
    <div style="position:absolute;bottom:24px;left:24px;width:90px;height:30px;border-radius:6px;background:rgba(255,255,255,0.9);"></div>
  </div>
  <div style="padding:28px 32px;">
    <h3 style="margin:0 0 4px;font-size:21px;font-weight:700;">${esc(item.name)}</h3>
    <div style="font-size:13px;font-weight:600;color:var(--cyan);letter-spacing:0.04em;text-transform:uppercase;margin-bottom:14px;">${esc(item.industry)}</div>
    <p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:var(--muted);">${esc(item.description)}</p>
    <span style="display:inline-block;padding:6px 14px;border-radius:999px;background:rgba(124,58,237,0.1);color:var(--violet);font-size:12.5px;font-weight:700;">${esc(item.tech)}</span>
  </div>
</div>`
    }).join('')
    const portfolioLink = portfolioHref
        ? `<div style="text-align:center;margin-top:36px;"><a href="${portfolioHref}" style="display:inline-block;padding:13px 30px;border-radius:8px;border:1.5px solid var(--violet);color:var(--violet);font-weight:700;font-size:15px;">Zobacz pełne portfolio</a></div>`
        : ''
    const inner = `
<section style="position:relative;padding:96px 48px;background:var(--bg-alt);overflow:hidden;">
  ${secNum(sectionNumber(num))}
  <div style="max-width:1060px;margin:0 auto;position:relative;z-index:1;">
    <div class="sec-eyebrow" style="font-size:13px;font-weight:600;letter-spacing:0.18em;text-transform:uppercase;color:var(--violet);">Realizacje</div>
    <h2 style="margin:12px 0 40px;font-size:40px;font-weight:700;letter-spacing:-0.02em;">${esc(b.title)}</h2>
    <div style="display:flex;flex-direction:column;gap:24px;">${cards}</div>
    ${portfolioLink}
  </div>
</section>`
    return editorWrap('portfolio', inner, 'Portfolio', editorMode)
}

function renderTestimonials(blocks: WebsiteV3Blocks, editorMode: boolean, num: number): string {
    const b = blocks.testimonials
    const testimonials = b.items.filter(t => editorMode || !SAMPLE_QUOTES.has(t.quote))
    if (!testimonials.length) return ''

    const cards = testimonials.map((t) => `
<div style="position:relative;padding:36px 32px 32px;border-radius:16px;background:rgba(124,58,237,0.04);border:1px solid rgba(124,58,237,0.12);">
  <div style="font-size:64px;font-weight:800;line-height:0.6;color:var(--violet);opacity:0.5;font-family:Georgia,serif;">&ldquo;</div>
  <p style="margin:8px 0 24px;font-size:17px;line-height:1.6;">${esc(t.quote)}</p>
  <div style="display:flex;align-items:center;gap:14px;">
    <div style="width:46px;height:46px;border-radius:50%;background:var(--grad);display:flex;align-items:center;justify-content:center;color:#fff;font-weight:700;font-size:15px;">${esc(t.initials)}</div>
    <div><div style="font-weight:700;font-size:15px;">${esc(t.name)}</div><div style="font-size:13px;color:var(--muted);">${esc(t.position)}</div></div>
  </div>
</div>`).join('')
    const inner = `
<section style="position:relative;padding:96px 48px;background:#fff;overflow:hidden;">
  ${secNum(sectionNumber(num))}
  <div style="max-width:1000px;margin:0 auto;position:relative;z-index:1;">
    <div class="sec-eyebrow" style="font-size:13px;font-weight:600;letter-spacing:0.18em;text-transform:uppercase;color:var(--violet);">Opinie klientów</div>
    <div class="pdf-keep">
    <h2 style="margin:12px 0 40px;font-size:40px;font-weight:700;letter-spacing:-0.02em;">${esc(b.title)}</h2>
    <div class="grid-2" style="display:grid;grid-template-columns:1fr 1fr;gap:24px;">${cards}</div>
    </div>
  </div>
</section>`
    return editorWrap('testimonials', inner, 'Referencje', editorMode)
}

function renderAbout(blocks: WebsiteV3Blocks, editorMode: boolean, num: number): string {
    const b = blocks.about
    const bio1 = editorMode ? b.bio1 : filledOr(b.bio1, DEFAULTS.about.bio1)
    const bio2 = editorMode ? b.bio2 : filledOr(b.bio2, DEFAULTS.about.bio2)
    const hasBio = Boolean(bio1 || bio2)
    const stats = b.stats.map((s) => `
<div style="padding:22px 26px;border-radius:14px;background:#fff;border:1px solid #E2E8F0;">
  <div style="font-size:40px;font-weight:800;color:var(--violet);line-height:1;">${esc(/^\d+$/.test(s.value) ? `${s.value}+` : s.value)}</div>
  <div style="font-size:13px;color:var(--muted);margin-top:4px;">${esc(s.label)}</div>
</div>`).join('')
    const inner = `
<section style="position:relative;padding:96px 48px;background:var(--bg-alt);overflow:hidden;">
  ${secNum(sectionNumber(num))}
  <div style="max-width:1040px;margin:0 auto;position:relative;z-index:1;">
    <div class="sec-eyebrow" style="font-size:13px;font-weight:600;letter-spacing:0.18em;text-transform:uppercase;color:var(--violet);">Kto to zrobi</div>
    <div class="pdf-keep">
    <h2 style="margin:12px 0 40px;font-size:40px;font-weight:700;letter-spacing:-0.02em;">${esc(b.title)}</h2>
    <div class="about-layout" style="display:grid;grid-template-columns:${hasBio ? '1.4fr 1fr' : '1fr'};gap:44px;align-items:center;">
      ${hasBio ? `<div>
        ${bio1 ? `<p style="margin:0 0 18px;font-size:17px;line-height:1.65;">${esc(bio1)}</p>` : ''}
        ${bio2 ? `<p style="margin:0 0 26px;font-size:16px;line-height:1.65;color:var(--muted);">${esc(bio2)}</p>` : ''}
      </div>` : ''}
      <div style="display:flex;flex-direction:${hasBio ? 'column' : 'row'};flex-wrap:wrap;gap:8px;">${stats}</div>
    </div>
    </div>
  </div>
</section>`
    return editorWrap('about', inner, 'O wykonawcy', editorMode)
}

function renderStack(blocks: WebsiteV3Blocks, editorMode: boolean): string {
    const b = blocks.stack
    const pills = b.technologies.map((t) =>
        `<span style="padding:11px 22px;border-radius:999px;border:1px solid rgba(124,58,237,0.5);color:var(--cyan);font-weight:600;font-size:15px;">${esc(t)}</span>`
    ).join('')
    const inner = `
<section class="pdf-keep" style="position:relative;padding:88px 48px;background:#0F172A;color:#fff;overflow:hidden;">
  <div style="position:absolute;inset:0;background:radial-gradient(50% 60% at 80% 10%,rgba(124,58,237,0.25),transparent 60%),radial-gradient(50% 60% at 10% 90%,rgba(6,182,212,0.2),transparent 60%);"></div>
  <div style="max-width:1000px;margin:0 auto;position:relative;z-index:1;text-align:center;">
    <div class="sec-eyebrow" style="font-size:13px;font-weight:600;letter-spacing:0.18em;text-transform:uppercase;color:var(--cyan);">Technologie</div>
    <h2 style="margin:12px 0 40px;font-size:40px;font-weight:700;letter-spacing:-0.02em;color:#fff;">${esc(b.title)}</h2>
    <div style="display:flex;flex-wrap:wrap;justify-content:center;gap:14px;">${pills}</div>
  </div>
</section>`
    return editorWrap('stack', inner, 'Technologie', editorMode)
}

function renderTerms(blocks: WebsiteV3Blocks, editorMode: boolean, num: number): string {
    const b = blocks.terms
    const cards = b.guarantees.map((g) => `
<div style="text-align:center;padding:34px 24px;border-radius:16px;background:var(--bg-alt);border:1px solid #E2E8F0;">
  <div style="font-size:42px;line-height:1;">${esc(g.emoji)}</div>
  <div style="font-weight:700;font-size:18px;margin:16px 0 8px;">${esc(g.title)}</div>
  <p style="margin:0;font-size:14px;color:var(--muted);line-height:1.55;">${esc(g.description)}</p>
</div>`).join('')
    const inner = `
<section style="position:relative;padding:96px 48px;background:#fff;overflow:hidden;">
  ${secNum(sectionNumber(num))}
  <div style="max-width:1040px;margin:0 auto;position:relative;z-index:1;">
    <div class="sec-eyebrow" style="font-size:13px;font-weight:600;letter-spacing:0.18em;text-transform:uppercase;color:var(--violet);">Spokój i bezpieczeństwo</div>
    <h2 style="margin:12px 0 44px;font-size:40px;font-weight:700;letter-spacing:-0.02em;">${esc(b.title)}</h2>
    <div class="grid-3" style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:24px;">${cards}</div>
    <div class="pdf-keep" style="margin-top:32px;padding:26px 30px;border-radius:12px;background:rgba(124,58,237,0.08);border-left:4px solid var(--violet);">
      <div style="font-weight:700;margin-bottom:12px;">Warunki formalne</div>
      <div style="display:flex;flex-direction:column;gap:10px;font-size:15px;line-height:1.5;">
        <div><strong>Płatność:</strong> ${esc(b.paymentTerms)}</div>
        <div><strong>Forma umowy:</strong> ${esc(b.contractForm)}</div>
        <div><strong>Prawa autorskie:</strong> ${esc(b.copyrightTerms)}</div>
      </div>
    </div>
  </div>
</section>`
    return editorWrap('terms', inner, 'Warunki', editorMode)
}

function renderFooter(data: WebsiteV3OfferData, blocks: WebsiteV3Blocks, editorMode: boolean): string {
    const b = blocks.footer
    const ci = data.user.companyInfo
    const website = ci?.website ?? ''
    const email = ci?.email || data.user.email
    const logo = safeImageSrc(ci?.logoDark || ci?.logoLight || ci?.logo)
    const logoHtml = logo
        ? `<img src="${logo}" alt="logo" style="max-width:72px;max-height:52px;object-fit:contain;" />`
        : companyMark(ci?.name, 44)
    const validUntil = formatDate(resolveValidUntil(data, blocks.cover.validityDays))
    const inner = `
<section id="cta" class="pdf-full-bleed v3-cta" style="position:relative;padding:88px 48px 56px;background:var(--grad);color:#fff;overflow:hidden;text-align:center;">
  <div style="position:absolute;inset:0;background:radial-gradient(40% 60% at 50% 0%,rgba(255,255,255,0.18),transparent 60%);"></div>
  <div class="v3-cta-body" style="max-width:760px;margin:0 auto;position:relative;z-index:1;">
    <h2 style="margin:0;font-size:52px;font-weight:800;letter-spacing:-0.02em;line-height:1.05;">${esc(b.ctaHeadline)}</h2>
    <p style="margin:18px 0 36px;font-size:18px;color:rgba(255,255,255,0.9);">${esc(b.ctaSubtitle)}</p>
    <div data-sq-action="accept" style="display:inline-block;padding:18px 44px;border-radius:999px;background:#fff;color:var(--violet);font-weight:800;font-size:17px;letter-spacing:0.01em;box-shadow:0 14px 40px rgba(0,0,0,0.2);">AKCEPTUJĘ OFERTĘ I CHCĘ ZACZĄĆ</div>
    <div class="v3-cta-contact" style="margin-top:48px;padding-top:32px;border-top:1px solid rgba(255,255,255,0.2);display:flex;flex-direction:column;align-items:center;gap:14px;">
      <div style="display:flex;align-items:center;gap:12px;">
        ${logoHtml}
        ${website ? `<a href="${externalHref(website)}" style="font-weight:600;border-bottom:1px solid rgba(255,255,255,0.4);">${esc(websiteLabel(website))}</a>` : ''}
      </div>
      <div style="display:flex;flex-wrap:wrap;justify-content:center;gap:8px 24px;font-size:15px;color:rgba(255,255,255,0.92);">
        ${email ? `<span>✉ ${esc(email)}</span>` : ''}
        ${ci?.phone ? `<span>☎ ${esc(ci.phone)}</span>` : ''}
      </div>
      <div style="font-size:12px;color:rgba(255,255,255,0.65);margin-top:8px;">
        Oferta nr ${ph(data.number)} · ważna do ${ph(validUntil)} · Dokument poufny — przeznaczony wyłącznie dla adresata.
      </div>
    </div>
  </div>
</section>`
    return editorWrap('footer', inner, 'Stopka / CTA', editorMode)
}

// ── Section dispatcher ────────────────────────────────────────────────────────

function renderSection(
    key: WebsiteV3SectionKey,
    data: WebsiteV3OfferData,
    blocks: WebsiteV3Blocks,
    editorMode: boolean,
    sectionNum: number,
): string {
    switch (key) {
        case 'needs':        return renderNeeds(blocks, editorMode, sectionNum)
        case 'packages':     return renderPackages(data, blocks, editorMode, sectionNum)
        case 'process':      return renderProcess(blocks, editorMode, sectionNum)
        case 'scope':        return renderScope(blocks, editorMode, sectionNum)
        case 'timeline':     return renderTimeline(blocks, editorMode, sectionNum)
        case 'pricing':      return renderPricing(data, blocks, editorMode, sectionNum)
        case 'portfolio':    return renderPortfolio(blocks, editorMode, sectionNum)
        case 'testimonials': return renderTestimonials(blocks, editorMode, sectionNum)
        case 'about':        return renderAbout(blocks, editorMode, sectionNum)
        case 'stack':        return renderStack(blocks, editorMode)
        case 'terms':        return renderTerms(blocks, editorMode, sectionNum)
        default:             return ''
    }
}

// ── Main export ───────────────────────────────────────────────────────────────

export function buildWebsiteV3Html(
    data: WebsiteV3OfferData,
    options?: { editorMode?: boolean; zoom?: number },
): string {
    const editorMode = options?.editorMode ?? false
    const zoom = options?.zoom ?? 1
    const blocks = mergeWebsiteV3WithDefaults(data.blocks as Partial<WebsiteV3Blocks> | null)

    let sectionNum = 2
    const sectionsHtml = blocks.sections
        .filter((key) => blocks[key]?.enabled !== false)
        .map((key) => {
            const html = renderSection(key, data, blocks, editorMode, sectionNum)
            if (html && key !== 'stack') sectionNum++
            return withPageBreakAfter(html, blocks.pageBreakAfter.includes(key))
        })
        .join('\n')

    return buildHtmlDocument({
        title: `Oferta ${data.number} — ${data.title}`,
        css: buildCss(zoom),
        body: `<div style="max-width:1280px;margin:0 auto;background:#fff;box-shadow:0 0 80px rgba(15,23,42,0.06);">
${withPageBreakAfter(renderCover(data, blocks, editorMode), blocks.pageBreakAfter.includes('cover'))}
${sectionsHtml}
${renderFooter(data, blocks, editorMode)}
</div>`,
    })
}
