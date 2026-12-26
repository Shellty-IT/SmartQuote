// src/lib/pdf/universal-html.ts
// HTML generator for the "Szablon uniwersalny" offer template.
// Design: navy #1B3A5C + gold #C9A84C, Outfit Variable font (no external network).

import { buildHtmlDocument, escapeHtml as esc, safeHref, safeImageSrc } from './html-shell'
import { checkIcon } from './icons'
import { amountText, formatMoney, parseAmount, priceTypeLabel, PRICE_ON_REQUEST, resolveHeadlinePrice, splitByPercent } from './money'
import { externalHref, filledOr, websiteLabel, type OfferSummaryData } from './offer-summary'
import { withPageBreakAfter } from './section-layout'
import { buildDefaultUniversalBlocks, type UniversalBlocks, type UniversalSectionKey } from './universal-blocks'

export type UniversalOfferData = OfferSummaryData

const DEFAULTS = buildDefaultUniversalBlocks()

function resolveCover({ cover }: UniversalBlocks, offer: UniversalOfferData) {
    const defaults = DEFAULTS.cover
    return {
        serviceTitle: filledOr(cover.serviceTitle, defaults.serviceTitle, offer.title) || 'Oferta',
        clientName: filledOr(cover.clientName, defaults.clientName, offer.clientName),
        contractorName: filledOr(cover.contractorName, defaults.contractorName, offer.userCompanyName),
        contractorRole: filledOr(cover.contractorRole, defaults.contractorRole),
        contractorEmail: filledOr(cover.contractorEmail, defaults.contractorEmail, offer.userEmail),
        contractorPhone: filledOr(cover.contractorPhone, defaults.contractorPhone, offer.userPhone),
        website: filledOr(cover.websiteUrl, defaults.websiteUrl, offer.userWebsite),
        offerDate: cover.offerDate || offer.offerDate || '',
        validUntil: cover.validUntil || offer.validUntil || '',
    }
}

function resolvePrice({ pricing }: UniversalBlocks, offer: UniversalOfferData) {
    const { amount: offerAmount, label } = resolveHeadlinePrice({
        priceOverride: pricing.priceOverride,
        priceType: pricing.priceType,
        totalNet: offer.totalNet,
        totalGross: offer.totalGross,
    })
    const typedPrice = pricing.pricingMode === 'simple' ? pricing.simplePrice : ''
    const amount = parseAmount(typedPrice) || offerAmount
    const text = amountText(typedPrice, offer.currency, amount ? formatMoney(amount, offer.currency) : PRICE_ON_REQUEST)
    return { amount, text, label }
}

function withPriceLabel(text: string, label: string): string {
    return /\d/.test(text) ? `${text} ${label}` : text
}

function itemValue(item: UniversalBlocks['pricing']['categories'][0]['items'][0], currency?: string): string {
    const value = (parseAmount(item.qty) ?? 0) * (parseAmount(item.unitPrice) ?? 0)
    return value > 0 ? formatMoney(value, currency) : PRICE_ON_REQUEST
}

function paymentRows(payments: UniversalBlocks['pricing']['payments'], total: number | null, currency?: string) {
    const shares = total ? splitByPercent(total, payments.map(row => row.percent)) : []
    return payments.map((row, i) => ({
        ...row,
        amount: amountText(row.amount, currency, shares[i] ? formatMoney(shares[i], currency) : ''),
    }))
}

function editorWrap(editorMode: boolean, key: string, inner: string): string {
    if (!editorMode) return inner
    return `<div class="sq-block" data-key="${key}" style="cursor:pointer;outline-offset:2px;" onclick="event.stopPropagation();window.parent.postMessage({type:'sq:editBlock',blockKey:'${key}'},'*')">${inner}</div>`
}

// ── Cover ─────────────────────────────────────────────────────────────────────

function renderCover(blocks: UniversalBlocks, offer: UniversalOfferData, editorMode: boolean): string {
    const c = resolveCover(blocks, offer)
    const { offerDate, validUntil } = c
    const logoUrl = safeImageSrc(offer.userLogoDarkUrl || offer.userLogoUrl)

    const logoImg = logoUrl
        ? `<img src="${logoUrl}" alt="Logo" style="max-height:88px;max-width:260px;object-fit:contain;object-position:left top;" />`
        : `<span style="font-size:1.35rem;font-weight:700;letter-spacing:.03em;color:#fff;">${esc(c.contractorName)}</span>`

    const inner = `
<div class="pdf-full-bleed" style="background:#1B3A5C;color:#fff;min-height:100vh;position:relative;font-family:'Outfit Variable','Outfit',sans-serif;display:flex;flex-direction:column;">

  <!-- top bar -->
  <div style="display:flex;justify-content:space-between;align-items:flex-start;padding:40px 56px 0;">
    <div style="display:flex;flex-direction:column;gap:6px;">
      ${logoImg}
      <span style="font-size:.8rem;opacity:.7;margin-top:4px;">${esc(websiteLabel(c.website))}</span>
    </div>
    <div style="text-align:right;opacity:.7;">
      ${offer.offerNumber ? `<div style="font-size:.75rem;letter-spacing:.1em;text-transform:uppercase;margin-bottom:4px;">Nr oferty</div>
      <div style="font-size:.9rem;font-weight:600;">${esc(offer.offerNumber)}</div>` : ''}
      ${offerDate ? `<div style="font-size:.78rem;margin-top:6px;">${esc(offerDate)}</div>` : ''}
    </div>
  </div>

  <!-- accent line + title area -->
  <div style="flex:1;display:flex;align-items:center;padding:60px 56px;">
    <div style="display:flex;gap:32px;align-items:flex-start;max-width:700px;">
      <!-- gold vertical deco -->
      <div style="width:5px;background:#C9A84C;border-radius:3px;min-height:120px;flex-shrink:0;margin-top:6px;"></div>
      <div>
        <div style="font-size:.8rem;letter-spacing:.18em;text-transform:uppercase;color:#C9A84C;font-weight:600;margin-bottom:20px;">Oferta handlowa</div>
        <h1 style="font-size:2.8rem;font-weight:800;line-height:1.15;margin:0 0 28px;letter-spacing:-.01em;">${esc(c.serviceTitle)}</h1>
        <div style="height:2px;background:linear-gradient(90deg,#C9A84C 0%,transparent 70%);width:160px;margin-bottom:24px;"></div>
        ${c.clientName ? `<div style="font-size:.85rem;opacity:.7;margin-bottom:6px;letter-spacing:.06em;text-transform:uppercase;">Przygotowana dla</div>
        <div style="font-size:1.5rem;font-weight:700;">${esc(c.clientName)}</div>` : ''}
      </div>
    </div>
  </div>

  <!-- contractor info bottom-right -->
  <div style="padding:0 56px 40px;display:flex;justify-content:flex-end;">
    <div style="text-align:right;opacity:.85;">
      <div style="font-size:1rem;font-weight:700;">${esc(c.contractorName)}</div>
      <div style="font-size:.82rem;color:#C9A84C;margin-bottom:8px;">${esc(c.contractorRole)}</div>
      <div style="font-size:.8rem;opacity:.75;">${esc(c.contractorEmail)}</div>
      <div style="font-size:.8rem;opacity:.75;">${esc(c.contractorPhone)}</div>
    </div>
  </div>

  <!-- footer bar -->
  <div style="background:rgba(0,0,0,.25);padding:12px 56px;display:flex;justify-content:space-between;align-items:center;font-size:.75rem;opacity:.8;">
    <span>${offerDate ? `Data wystawienia: ${esc(offerDate)}` : 'Oferta handlowa'}</span>
    ${validUntil ? `<span>Ważna do: ${esc(validUntil)}</span>` : '<span>Poufne — wyłącznie dla adresata</span>'}
  </div>
</div>`
    return editorWrap(editorMode, 'cover', inner)
}

// ── Summary ───────────────────────────────────────────────────────────────────

function renderSummary(blocks: UniversalBlocks, offer: UniversalOfferData, editorMode: boolean): string {
    const s = blocks.summary
    const price = resolvePrice(blocks, offer)
    const valueDisplay = withPriceLabel(amountText(s.valueFact, offer.currency, price.text), price.label)
    const inner = `
<section style="padding:64px 56px;background:#fff;">
  <div style="max-width:900px;margin:0 auto;">
    <div class="sec-eyebrow" style="font-size:.72rem;letter-spacing:.18em;text-transform:uppercase;color:#C9A84C;font-weight:700;margin-bottom:10px;">${esc(s.eyebrow)}</div>
    <h2 style="font-size:1.9rem;font-weight:800;color:#1B3A5C;margin:0 0 40px;">${esc(s.title)}</h2>
    <div class="u-grid" style="display:grid;grid-template-columns:3fr 2fr;gap:40px;align-items:start;">
      <!-- lead text with gold left-border -->
      <div style="border-left:4px solid #C9A84C;padding-left:24px;">
        <p style="font-size:1rem;line-height:1.75;color:#0F172A;margin:0;white-space:pre-line;">${esc(s.leadText)}</p>
      </div>
      <!-- fact cards -->
      <div style="display:flex;flex-direction:column;gap:16px;">
        <div style="background:#F1F5F9;border-radius:12px;padding:18px 20px;">
          <div style="font-size:.68rem;letter-spacing:.12em;text-transform:uppercase;color:#475569;font-weight:600;margin-bottom:6px;">Zakres projektu</div>
          <div style="font-size:.95rem;font-weight:700;color:#1B3A5C;">${esc(s.scopeFact)}</div>
        </div>
        <div style="background:#F1F5F9;border-radius:12px;padding:18px 20px;">
          <div style="font-size:.68rem;letter-spacing:.12em;text-transform:uppercase;color:#475569;font-weight:600;margin-bottom:6px;">Szacowany czas</div>
          <div style="font-size:.95rem;font-weight:700;color:#1B3A5C;">${esc(s.timelineFact)}</div>
        </div>
        <div style="background:#1B3A5C;border-radius:12px;padding:18px 20px;">
          <div style="font-size:.68rem;letter-spacing:.12em;text-transform:uppercase;color:rgba(255,255,255,.65);font-weight:600;margin-bottom:6px;">Wartość inwestycji</div>
          <div style="font-size:1.15rem;font-weight:800;color:#C9A84C;">${esc(valueDisplay)}</div>
        </div>
      </div>
    </div>
  </div>
</section>`
    return editorWrap(editorMode, 'summary', inner)
}

// ── Needs ─────────────────────────────────────────────────────────────────────

function renderNeeds(blocks: UniversalBlocks, editorMode: boolean): string {
    const n = blocks.needs
    const inner = `
<section style="padding:64px 56px;background:#F1F5F9;">
  <div style="max-width:900px;margin:0 auto;">
    <div class="sec-eyebrow" style="font-size:.72rem;letter-spacing:.18em;text-transform:uppercase;color:#C9A84C;font-weight:700;margin-bottom:10px;">Analiza potrzeb</div>
    <h2 style="font-size:1.9rem;font-weight:800;color:#1B3A5C;margin:0 0 12px;">Dlaczego ten projekt?</h2>
    ${n.sourceNote ? `<p style="font-size:.82rem;color:#475569;margin:0 0 36px;">Na podstawie: ${esc(n.sourceNote)}</p>` : '<div style="margin-bottom:36px;"></div>'}
    <div class="u-grid" style="display:grid;grid-template-columns:repeat(3,1fr);gap:24px;">
      <div style="background:#fff;border-radius:14px;padding:24px;border-top:4px solid #EF4444;">
        <div style="font-size:.7rem;letter-spacing:.12em;text-transform:uppercase;color:#EF4444;font-weight:700;margin-bottom:10px;">🔥 Wyzwanie</div>
        <p style="font-size:.9rem;line-height:1.65;color:#0F172A;margin:0;white-space:pre-line;">${esc(n.challengeText)}</p>
      </div>
      <div style="background:#fff;border-radius:14px;padding:24px;border-top:4px solid #1B3A5C;">
        <div style="font-size:.7rem;letter-spacing:.12em;text-transform:uppercase;color:#1B3A5C;font-weight:700;margin-bottom:10px;">🎯 Cel</div>
        <p style="font-size:.9rem;line-height:1.65;color:#0F172A;margin:0;white-space:pre-line;">${esc(n.goalText)}</p>
      </div>
      <div style="background:#fff;border-radius:14px;padding:24px;border-top:4px solid #C9A84C;">
        <div style="font-size:.7rem;letter-spacing:.12em;text-transform:uppercase;color:#C9A84C;font-weight:700;margin-bottom:10px;">✅ Oczekiwany rezultat</div>
        <p style="font-size:.9rem;line-height:1.65;color:#0F172A;margin:0;white-space:pre-line;">${esc(n.resultText)}</p>
      </div>
    </div>
  </div>
</section>`
    return editorWrap(editorMode, 'needs', inner)
}

// ── Scope ─────────────────────────────────────────────────────────────────────

function renderScope(blocks: UniversalBlocks, editorMode: boolean): string {
    const s = blocks.scope
    const inner = `
<section style="padding:64px 56px;background:#fff;">
  <div style="max-width:900px;margin:0 auto;">
    <div class="sec-eyebrow" style="font-size:.72rem;letter-spacing:.18em;text-transform:uppercase;color:#C9A84C;font-weight:700;margin-bottom:10px;">Zakres prac</div>
    <h2 style="font-size:1.9rem;font-weight:800;color:#1B3A5C;margin:0 0 32px;">Co realizujemy?</h2>

    <!-- deliverables table -->
    <table style="width:100%;border-collapse:collapse;margin-bottom:36px;font-size:.88rem;">
      <thead>
        <tr style="background:#1B3A5C;color:#fff;">
          <th style="padding:12px 16px;text-align:left;font-weight:600;width:64px;border-radius:8px 0 0 0;">Lp.</th>
          <th style="padding:12px 16px;text-align:left;font-weight:600;">Nazwa</th>
          <th style="padding:12px 16px;text-align:left;font-weight:600;border-radius:0 8px 0 0;">Opis</th>
        </tr>
      </thead>
      <tbody>
        ${s.items.map((item, i) => `
        <tr style="border-bottom:1px solid #E2E8F0;${i % 2 === 1 ? 'background:#F8FAFC;' : ''}">
          <td style="padding:12px 16px;color:#475569;vertical-align:top;white-space:nowrap;">${i + 1}.</td>
          <td style="padding:12px 16px;font-weight:600;color:#0F172A;vertical-align:top;">
            ${esc(item.name)}
            ${item.optional ? '<span style="display:inline-block;margin-left:6px;background:#C9A84C;color:#fff;font-size:.62rem;padding:1px 6px;border-radius:4px;font-weight:700;letter-spacing:.06em;vertical-align:middle;">OPT</span>' : ''}
          </td>
          <td style="padding:12px 16px;color:#475569;vertical-align:top;">${esc(item.description)}</td>
        </tr>`).join('')}
      </tbody>
    </table>

    <!-- exclusions -->
    ${s.excludes.length > 0 ? `
    <div style="margin-bottom:24px;">
      <div style="font-size:.8rem;font-weight:700;color:#1B3A5C;margin-bottom:10px;">Poza zakresem oferty:</div>
      <ul style="list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:6px;">
        ${s.excludes.map(e => `<li style="font-size:.85rem;color:#475569;padding-left:16px;position:relative;">— ${esc(e)}</li>`).join('')}
      </ul>
    </div>` : ''}

    <!-- assumptions infobox -->
    ${s.assumptionText ? `
    <div style="background:#FFF9EC;border-left:4px solid #C9A84C;border-radius:0 8px 8px 0;padding:16px 20px;">
      <div style="font-size:.72rem;font-weight:700;text-transform:uppercase;letter-spacing:.1em;color:#C9A84C;margin-bottom:6px;">⚠️ Założenia i warunki realizacji</div>
      <p style="font-size:.85rem;line-height:1.65;color:#0F172A;margin:0;">${esc(s.assumptionText)}</p>
    </div>` : ''}
  </div>
</section>`
    return editorWrap(editorMode, 'scope', inner)
}

// ── Timeline ──────────────────────────────────────────────────────────────────

function renderTimeline(blocks: UniversalBlocks, editorMode: boolean): string {
    const t = blocks.timeline
    const inner = `
<section style="padding:64px 56px;background:#F1F5F9;">
  <div style="max-width:900px;margin:0 auto;">
    <div class="sec-eyebrow" style="font-size:.72rem;letter-spacing:.18em;text-transform:uppercase;color:#C9A84C;font-weight:700;margin-bottom:10px;">Harmonogram</div>
    <h2 style="font-size:1.9rem;font-weight:800;color:#1B3A5C;margin:0 0 48px;">Plan pracy</h2>

    <!-- horizontal timeline -->
    ${t.steps.length > 0 ? `<div style="position:relative;padding-bottom:20px;">
      <!-- connector line -->
      <div class="u-line" style="position:absolute;top:28px;left:calc(100% / ${t.steps.length} / 2);right:calc(100% / ${t.steps.length} / 2);height:2px;background:linear-gradient(90deg,#C9A84C,#1B3A5C);z-index:0;"></div>

      <div class="u-grid" style="display:grid;grid-template-columns:repeat(${t.steps.length},1fr);gap:0;position:relative;z-index:1;">
        ${t.steps.map((step, i) => `
        <div style="display:flex;flex-direction:column;align-items:center;text-align:center;padding:0 8px;">
          <!-- circle -->
          <div style="width:56px;height:56px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:1rem;margin-bottom:16px;position:relative;z-index:2;
            ${step.active
                ? 'background:#C9A84C;color:#fff;box-shadow:0 0 0 4px rgba(201,168,76,.3);'
                : 'background:#fff;color:#1B3A5C;border:2px solid #CBD5E1;'}">
            ${i + 1}
          </div>
          <div style="font-size:.82rem;font-weight:700;color:#1B3A5C;margin-bottom:4px;">${esc(step.name)}</div>
          <div style="font-size:.72rem;color:#C9A84C;font-weight:600;margin-bottom:6px;">${esc(step.duration)}</div>
          <div style="font-size:.75rem;color:#475569;line-height:1.5;">${esc(step.description)}</div>
        </div>`).join('')}
      </div>
    </div>` : ''}

    <!-- date boxes -->
    ${(t.startDate || t.endDate) ? `
    <div style="display:flex;gap:16px;margin-top:36px;">
      ${t.startDate ? `
      <div style="background:#fff;border-radius:10px;padding:14px 20px;border-left:3px solid #C9A84C;flex:1;">
        <div style="font-size:.68rem;text-transform:uppercase;letter-spacing:.1em;color:#475569;margin-bottom:4px;">Planowany start</div>
        <div style="font-size:.95rem;font-weight:700;color:#1B3A5C;">${esc(t.startDate)}</div>
      </div>` : ''}
      ${t.endDate ? `
      <div style="background:#fff;border-radius:10px;padding:14px 20px;border-left:3px solid #1B3A5C;flex:1;">
        <div style="font-size:.68rem;text-transform:uppercase;letter-spacing:.1em;color:#475569;margin-bottom:4px;">Planowane zakończenie</div>
        <div style="font-size:.95rem;font-weight:700;color:#1B3A5C;">${esc(t.endDate)}</div>
      </div>` : ''}
    </div>` : ''}
  </div>
</section>`
    return editorWrap(editorMode, 'timeline', inner)
}

// ── Pricing ───────────────────────────────────────────────────────────────────

function renderPricing(blocks: UniversalBlocks, offer: UniversalOfferData, editorMode: boolean): string {
    const p = blocks.pricing
    const inner = p.pricingMode === 'simple'
        ? renderPricingSimple(blocks, offer)
        : renderPricingDetailed(blocks, offer)
    return editorWrap(editorMode, 'pricing', inner)
}

function renderPricingSimple(blocks: UniversalBlocks, offer: UniversalOfferData): string {
    const p = blocks.pricing
    const { amount, text, label } = resolvePrice(blocks, offer)
    return `
<section style="padding:64px 56px;background:#fff;">
  <div style="max-width:900px;margin:0 auto;">
    <div class="sec-eyebrow" style="font-size:.72rem;letter-spacing:.18em;text-transform:uppercase;color:#C9A84C;font-weight:700;margin-bottom:10px;">Wycena</div>
    <h2 style="font-size:1.9rem;font-weight:800;color:#1B3A5C;margin:0 0 36px;">Inwestycja</h2>
    <div class="u-grid" style="display:grid;grid-template-columns:1fr 1fr;gap:32px;align-items:start;">
      <!-- price card -->
      <div style="background:#1B3A5C;border-radius:16px;padding:36px;">
        <div style="font-size:.72rem;letter-spacing:.12em;text-transform:uppercase;color:rgba(255,255,255,.65);margin-bottom:16px;">Łączna wartość projektu</div>
        <div style="font-size:2.3rem;font-weight:800;color:#C9A84C;line-height:1.1;">${esc(text)}</div>
        ${/\d/.test(text) ? `<div style="font-size:.85rem;color:rgba(255,255,255,.7);margin-top:6px;">${label}</div>` : ''}
        <div style="height:1px;background:rgba(255,255,255,.15);margin:24px 0;"></div>
        <ul style="list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:10px;">
          ${p.simpleIncludes.map(item => `
          <li style="display:flex;align-items:flex-start;gap:8px;font-size:.85rem;color:rgba(255,255,255,.85);">
            <span style="flex-shrink:0; margin-top:2px;">${checkIcon('#C9A84C')}</span>
            <span>${esc(item)}</span>
          </li>`).join('')}
        </ul>
      </div>
      <!-- payment schedule -->
      <div>
        <div style="font-size:.8rem;font-weight:700;color:#1B3A5C;margin-bottom:16px;">Harmonogram płatności</div>
        <div style="display:flex;flex-direction:column;gap:12px;">
          ${paymentRows(p.payments, amount, offer.currency).map(row => `
          <div style="border-left:3px solid #C9A84C;padding:14px 16px;border-radius:0 8px 8px 0;background:#F8FAFC;">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
              <span style="font-size:.82rem;font-weight:600;color:#0F172A;">${esc(row.when)}</span>
              <span style="font-size:.82rem;font-weight:700;color:#1B3A5C;">${esc(row.percent)}%</span>
            </div>
            ${row.amount ? `<div style="font-size:.75rem;color:#475569;">${esc(withPriceLabel(row.amount, label))}</div>` : ''}
          </div>`).join('')}
        </div>
        ${p.paymentNote ? `<p style="font-size:.78rem;color:#475569;margin-top:16px;line-height:1.6;">${esc(p.paymentNote)}</p>` : ''}
      </div>
    </div>
  </div>
</section>`
}

function renderPricingDetailed(blocks: UniversalBlocks, offer: UniversalOfferData): string {
    const p = blocks.pricing
    const { currency } = offer
    const { amount, text } = resolvePrice(blocks, offer)
    const label = priceTypeLabel(p.priceType === 'gross' ? 'gross' : 'net')
    return `
<section style="padding:64px 56px;background:#fff;">
  <div style="max-width:900px;margin:0 auto;">
    <div class="sec-eyebrow" style="font-size:.72rem;letter-spacing:.18em;text-transform:uppercase;color:#C9A84C;font-weight:700;margin-bottom:10px;">Wycena szczegółowa</div>
    <h2 style="font-size:1.9rem;font-weight:800;color:#1B3A5C;margin:0 0 32px;">Zestawienie kosztów</h2>

    ${p.categories.map(cat => `
    <div style="margin-bottom:28px;">
      <div style="font-size:.78rem;font-weight:700;text-transform:uppercase;letter-spacing:.1em;color:#1B3A5C;padding:8px 0;margin-bottom:0;border-bottom:2px solid #1B3A5C;">${esc(cat.name)}</div>
      <table style="width:100%;border-collapse:collapse;font-size:.85rem;">
        <tbody>
          ${cat.items.map((item, i) => `
          <tr style="border-bottom:1px solid #E2E8F0;${i % 2 === 1 ? 'background:#F8FAFC;' : ''}">
            <td style="padding:11px 12px;font-weight:600;color:#0F172A;">
              ${esc(item.name)}
              ${item.optional ? '<span style="display:inline-block;margin-left:6px;background:#C9A84C;color:#fff;font-size:.6rem;padding:1px 5px;border-radius:4px;font-weight:700;letter-spacing:.06em;">OPT</span>' : ''}
              <div style="font-size:.75rem;font-weight:400;color:#475569;">${esc(item.description)}</div>
            </td>
            <td style="padding:11px 12px;color:#475569;text-align:center;white-space:nowrap;">${esc(item.qty)} ${esc(item.unit)}</td>
            <td style="padding:11px 12px;color:#475569;text-align:right;white-space:nowrap;">${esc(amountText(item.unitPrice, currency, '—'))}</td>
            <td style="padding:11px 12px;font-weight:700;color:#1B3A5C;text-align:right;white-space:nowrap;">${esc(amountText(item.value, currency, itemValue(item, currency)))}</td>
          </tr>`).join('')}
        </tbody>
      </table>
    </div>`).join('')}

    ${amount ? `
    <div style="display:flex;justify-content:flex-end;align-items:baseline;gap:14px;border-top:2px solid #1B3A5C;padding-top:14px;margin-top:8px;">
      <span style="font-size:.8rem;font-weight:700;text-transform:uppercase;letter-spacing:.1em;color:#1B3A5C;">Razem (${label})</span>
      <span style="font-size:1.5rem;font-weight:800;color:#1B3A5C;">${esc(text)}</span>
    </div>` : ''}

    <!-- payment schedule -->
    <div style="margin-top:36px;display:grid;grid-template-columns:1fr 1fr;gap:32px;align-items:start;">
      <div>
        <div style="font-size:.8rem;font-weight:700;color:#1B3A5C;margin-bottom:14px;">Harmonogram płatności</div>
        <div style="display:flex;flex-direction:column;gap:10px;">
          ${paymentRows(p.payments, amount, currency).map(row => `
          <div style="display:flex;align-items:center;gap:12px;border-left:3px solid #C9A84C;padding:12px 14px;background:#F8FAFC;border-radius:0 8px 8px 0;">
            <span style="font-weight:800;color:#1B3A5C;min-width:36px;">${esc(row.percent)}%</span>
            <span style="font-size:.82rem;color:#0F172A;flex:1;">${esc(row.when)}</span>
            ${row.amount ? `<span style="font-size:.78rem;color:#475569;white-space:nowrap;">${esc(row.amount)}</span>` : ''}
          </div>`).join('')}
        </div>
      </div>
      ${p.paymentNote ? `
      <div style="background:#F1F5F9;border-radius:12px;padding:20px 22px;">
        <div style="font-size:.7rem;font-weight:700;text-transform:uppercase;letter-spacing:.1em;color:#475569;margin-bottom:8px;">Warunki płatności</div>
        <p style="font-size:.82rem;line-height:1.65;color:#0F172A;margin:0;">${esc(p.paymentNote)}</p>
      </div>` : ''}
    </div>
  </div>
</section>`
}

// ── Terms ─────────────────────────────────────────────────────────────────────

function renderTerms(blocks: UniversalBlocks, editorMode: boolean): string {
    const t = blocks.terms
    const inner = `
<section style="padding:64px 56px;background:#F1F5F9;">
  <div style="max-width:900px;margin:0 auto;">
    <div class="sec-eyebrow" style="font-size:.72rem;letter-spacing:.18em;text-transform:uppercase;color:#C9A84C;font-weight:700;margin-bottom:10px;">Warunki współpracy</div>
    <h2 style="font-size:1.9rem;font-weight:800;color:#1B3A5C;margin:0 0 36px;">Zasady i reguły</h2>
    <div class="u-grid" style="display:grid;grid-template-columns:repeat(3,1fr);gap:20px;">
      ${t.cards.map(card => `
      <div style="background:#fff;border-radius:12px;padding:22px 20px;">
        <div style="font-size:1.4rem;margin-bottom:10px;">${esc(card.icon)}</div>
        <div style="font-size:.85rem;font-weight:700;color:#1B3A5C;margin-bottom:8px;">${esc(card.title)}</div>
        <p style="font-size:.8rem;line-height:1.65;color:#475569;margin:0;">${esc(card.text)}</p>
      </div>`).join('')}
    </div>
  </div>
</section>`
    return editorWrap(editorMode, 'terms', inner)
}

// ── Footer / CTA ──────────────────────────────────────────────────────────────

function renderFooter(
    blocks: UniversalBlocks,
    offer: UniversalOfferData,
    editorMode: boolean,
): string {
    const f = blocks.footer
    const cover = resolveCover(blocks, offer)
    const companyName = offer.userCompanyName || cover.contractorName
    const email = filledOr(f.footerEmail, DEFAULTS.footer.footerEmail, cover.contractorEmail)
    const phone = filledOr(f.footerPhone, DEFAULTS.footer.footerPhone, cover.contractorPhone)
    const website = filledOr(f.footerWebsite, DEFAULTS.footer.footerWebsite, cover.website)
    const socialLinks = [['LinkedIn', f.linkedinUrl], ['GitHub', f.githubUrl]]
        .map(([label, url]) => ({ label, href: externalHref(url) }))
        .filter(link => link.href)
        .map(link => `<a href="${link.href}" style="font-size:.75rem;color:rgba(255,255,255,.7);text-decoration:none;">${link.label}</a>`)
        .join('')
    const summaryRows = [['Nr oferty', offer.offerNumber], ['Klient', cover.clientName], ['Ważna do', cover.validUntil]]
        .filter(([, value]) => value)
        .map(([label, value]) => `<div style="display:flex;justify-content:space-between;gap:12px;"><span style="color:rgba(255,255,255,.55);white-space:nowrap;">${label}</span><span style="color:#fff;font-weight:600;text-align:right;">${esc(value)}</span></div>`)
        .join('')
    const logoUrl = safeImageSrc(offer.userLogoDarkUrl || offer.userLogoUrl)

    const logoImg = logoUrl
        ? `<img src="${logoUrl}" alt="Logo" style="max-height:44px;max-width:140px;object-fit:contain;margin-bottom:10px;" />`
        : `<div style="font-size:1.1rem;font-weight:700;color:#fff;margin-bottom:10px;">${esc(companyName)}</div>`

    const inner = `
<footer>
  <!-- CTA band -->
  <div style="background:#C9A84C;padding:56px;text-align:center;">
    <h2 style="font-size:2.2rem;font-weight:800;color:#1B3A5C;margin:0 0 14px;">${esc(f.ctaTitle)}</h2>
    <p style="font-size:1rem;color:#1B3A5C;margin:0 0 32px;">${esc(f.ctaSubtitle)} <strong>${esc(f.responseHours)}h</strong>.</p>
    <div style="display:flex;gap:16px;justify-content:center;flex-wrap:wrap;">
      <a href="#" data-sq-action="accept" style="background:#1B3A5C;color:#fff;padding:14px 32px;border-radius:8px;font-weight:700;font-size:.9rem;text-decoration:none;border:2px solid #1B3A5C;display:inline-block;">
        Akceptuję ofertę
      </a>
      ${email ? `<a href="${safeHref(`mailto:${email}`)}" style="background:transparent;color:#1B3A5C;padding:14px 32px;border-radius:8px;font-weight:700;font-size:.9rem;text-decoration:none;border:2px solid #1B3A5C;display:inline-block;">
        Napisz teraz
      </a>` : ''}
      ${phone ? `<a href="${safeHref(`tel:${phone.replace(/\s/g, '')}`)}" style="background:transparent;color:#1B3A5C;padding:14px 32px;border-radius:8px;font-weight:700;font-size:.9rem;text-decoration:none;border:2px solid #1B3A5C;display:inline-block;">
        Zadzwoń
      </a>` : ''}
    </div>
  </div>

  <!-- 3-col footer -->
  <div style="background:#1B3A5C;color:#fff;padding:48px 56px;">
    <div style="max-width:900px;margin:0 auto;display:grid;grid-template-columns:1fr 1fr 1fr;gap:48px;" class="u-grid">
      <!-- col 1: logo + tagline + links -->
      <div>
        ${logoImg}
        <p style="font-size:.8rem;color:rgba(255,255,255,.65);line-height:1.6;margin:0 0 16px;">${esc(f.tagline)}</p>
        <div style="display:flex;gap:12px;">
          ${socialLinks}
        </div>
      </div>
      <!-- col 2: contact -->
      <div>
        <div style="font-size:.72rem;text-transform:uppercase;letter-spacing:.1em;color:rgba(255,255,255,.5);margin-bottom:14px;">Kontakt</div>
        ${[['📧', email], ['📞', phone], ['🌐', websiteLabel(website)]].filter(([, value]) => value).map(([icon, value]) => `
        <div style="font-size:.85rem;color:rgba(255,255,255,.85);margin-bottom:8px;overflow-wrap:anywhere;">${icon} ${esc(value)}</div>`).join('')}
      </div>
      <!-- col 3: offer summary box -->
      <div>
        <div style="font-size:.72rem;text-transform:uppercase;letter-spacing:.1em;color:rgba(255,255,255,.5);margin-bottom:14px;">Podsumowanie oferty</div>
        <div style="display:flex;flex-direction:column;gap:8px;font-size:.82rem;">
          ${summaryRows}
        </div>
      </div>
    </div>
  </div>

  <!-- bottom bar -->
  <div style="background:#132B46;padding:12px 56px;display:flex;justify-content:space-between;align-items:center;font-size:.72rem;color:rgba(255,255,255,.4);">
    <span>© ${new Date().getFullYear()} ${companyName ? `${esc(companyName)} — ` : ''}Dokument poufny</span>
  </div>
</footer>`
    return editorWrap(editorMode, 'footer', inner)
}

// ── Section dispatcher ────────────────────────────────────────────────────────

function renderSection(key: UniversalSectionKey, blocks: UniversalBlocks, offer: UniversalOfferData, editorMode: boolean): string {
    switch (key) {
        case 'summary':  return renderSummary(blocks, offer, editorMode)
        case 'needs':    return renderNeeds(blocks, editorMode)
        case 'scope':    return renderScope(blocks, editorMode)
        case 'timeline': return renderTimeline(blocks, editorMode)
        case 'pricing':  return renderPricing(blocks, offer, editorMode)
        case 'terms':    return renderTerms(blocks, editorMode)
    }
}

// ── Main export ───────────────────────────────────────────────────────────────

export function buildUniversalHtml(
    blocks: UniversalBlocks,
    offer: UniversalOfferData,
    options?: { editorMode?: boolean },
): string {
    const editorMode = options?.editorMode ?? false

    const editorCss = editorMode ? `
  .sq-block:hover { outline: 2px dashed #C9A84C !important; outline-offset: 2px; }` : ''

    const sections = blocks.sections
        .map(key => withPageBreakAfter(
            renderSection(key, blocks, offer, editorMode),
            blocks.pageBreakAfter.includes(key),
        ))
        .join('\n')

    return buildHtmlDocument({
        title: `${resolveCover(blocks, offer).serviceTitle} — Oferta`,
        css: `*,*::before,*::after{box-sizing:border-box;margin:0;padding:0;}
html,body{font-family:'Outfit Variable','Outfit',sans-serif;background:#fff;color:#0F172A;-webkit-print-color-adjust:exact;print-color-adjust:exact;}
a{color:inherit;text-decoration:none;}
img{display:block;}
@media print{
  *{-webkit-print-color-adjust:exact !important;print-color-adjust:exact !important;}
  section{padding:40px 44px !important;}
  footer{break-inside:avoid-page;}
  @page{size:A4;margin:10mm 0;}
}
@media screen and (max-width:640px){
  section{padding:40px 22px !important;}
  .u-grid{grid-template-columns:1fr !important;gap:20px !important;}
  .u-line{display:none;}
}
${editorCss}`,
        body: `${withPageBreakAfter(renderCover(blocks, offer, editorMode), blocks.pageBreakAfter.includes('cover'))}
${sections}
${renderFooter(blocks, offer, editorMode)}`,
    })
}
