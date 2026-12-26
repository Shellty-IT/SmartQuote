import { blank, blankFieldCss } from './contract-text'
import { buildContractPageRule, CONTRACT_ORPHANS_CSS, escapeHtml as esc, safeImageSrc } from './html-shell'
import { filledOr } from './offer-summary'

export interface NavyContractHtmlOptions {
    editorMode?: boolean
    zoom?: number
    activeSection?: string | null
}

interface NavyContractHeader {
    contractNumber: string
    date: string
    website: string
    city: string
    logoUrl: string
    logoDarkUrl: string
}

interface Signatory {
    role: string
    name: string
    date: string
}

const WEBSITE_PLACEHOLDER = 'www.twoja-strona.pl'

export function sectionAttr(key: string, editorMode: boolean, activeSection?: string | null): string {
    if (!editorMode) return ''
    const isActive = activeSection === key
    return ` data-sq-section="${key}" style="cursor:pointer;border-radius:4px;${isActive ? 'outline:2px solid #C9A84C;outline-offset:2px;' : ''}"`
}

export function clauseHeading<K extends string>(sections: readonly K[], key: K, title: string): string {
    return `<h2>§ ${sections.indexOf(key) + 1} — ${title}</h2>`
}

export function renderLogo(
    { logoUrl, logoDarkUrl }: { logoUrl: string; logoDarkUrl: string },
    companyName: string,
    editorMode: boolean,
): string {
    const src = safeImageSrc(logoDarkUrl || logoUrl)
    if (src) return `<img src="${src}" alt="Logo firmy" style="display:block;max-width:120px;max-height:48px;object-fit:contain;object-position:left center;" />`
    if (companyName) return `<div style="color:#fff;font-size:15px;font-weight:700;">${esc(companyName)}</div>`
    return editorMode
        ? `<div style="width:68px;height:40px;border:1px solid rgba(201,168,76,.6);display:flex;align-items:center;justify-content:center;color:#C9A84C;font-size:10px;font-weight:600;letter-spacing:2px;">LOGO</div>`
        : ''
}

export function renderNavyHeader(
    header: NavyContractHeader,
    { title, companyName, editorMode }: { title: string; companyName: string; editorMode: boolean },
): string {
    const website = filledOr(header.website, WEBSITE_PLACEHOLDER)
    return `
<div style="width:100%;background:#1B3A5C;">
  <div class="bar-inner" style="display:flex;justify-content:space-between;align-items:center;gap:16px;">
    <div style="display:flex;align-items:center;gap:14px;min-width:0;">
      ${renderLogo(header, companyName, editorMode)}
      ${website ? `<span style="color:#C9A84C;font-size:13px;font-weight:500;overflow-wrap:anywhere;">${esc(website)}</span>` : ''}
    </div>
    <div class="bar-meta" style="text-align:right;color:#fff;font-size:11px;line-height:1.8;">
      <div>Nr umowy: <span style="color:#C9A84C;font-weight:600;">${blank(header.contractNumber, 'NR / ROK')}</span></div>
      <div>Data: ${blank(header.date, 'DD.MM.RRRR')}</div>
    </div>
  </div>
</div>
<div class="titlebar" style="padding:34px 48px 0;">
  <h1 style="text-align:center;color:#1B3A5C;font-size:22px;font-weight:700;margin:0;letter-spacing:.3px;line-height:1.35;">${title}</h1>
  <p style="text-align:center;color:#475569;font-style:italic;font-size:13px;margin:12px 0 0;">zawarta dnia ${blank(header.date, 'DD.MM.RRRR')} w ${blank(header.city, 'MIEJSCOWOŚĆ')}</p>
</div>`
}

export function renderNavySignatures(signatories: Signatory[], note = ''): string {
    const columns = signatories.map(({ role, name, date }) => `
    <div>
      <div style="font-size:11px;font-weight:700;letter-spacing:1px;color:#1B3A5C;text-transform:uppercase;margin-bottom:54px;">${role}</div>
      <div style="border-bottom:1px solid #0F172A;width:200px;margin:0 auto;"></div>
      <div style="margin-top:8px;font-size:12px;">${blank(name, 'IMIĘ NAZWISKO')}</div>
      <div style="margin-top:4px;font-size:11px;color:#475569;">Data: ${blank(date, 'DATA')}</div>
    </div>`).join('')
    return `
<div class="pdf-keep" style="border-top:1px solid #E2E8F0;margin-top:40px;padding-top:32px;break-before:avoid-page;">
  <div class="two-col" style="gap:48px;text-align:center;">${columns}
  </div>
  ${note ? `<p style="text-align:center;font-size:11px;color:#475569;margin:24px auto 0;max-width:560px;line-height:1.6;">${esc(note)}</p>` : ''}
</div>`
}

export function renderNavyFooter(header: NavyContractHeader, contacts: string[]): string {
    const details = [...contacts, filledOr(header.website, WEBSITE_PLACEHOLDER)].filter(Boolean)
    if (!details.length && !header.contractNumber) return ''
    return `
<div class="doc-footer" style="background:#F8FAFC;border-top:1px solid #E2E8F0;padding:16px 48px;text-align:center;color:#475569;font-size:11px;line-height:1.7;">
  ${details.length ? `<div>${details.map(esc).join(' · ')}</div>` : ''}
  ${header.contractNumber ? `<div style="margin-top:4px;">Nr umowy: ${esc(header.contractNumber)}</div>` : ''}
</div>`
}

export function buildNavyContractCss({ editorMode, zoom, contractNumber, paragraphMargin = 6 }: {
    editorMode: boolean
    zoom: number
    contractNumber: string
    paragraphMargin?: number
}): string {
    return `*{box-sizing:border-box;}
html,body{margin:0;padding:0;}
body{background:#EEF1F5;font-family:'Source Sans 3',system-ui,sans-serif;color:#0F172A;font-size:${zoom < 0.8 ? 13 : 13.5}px;line-height:1.65;-webkit-font-smoothing:antialiased;}
.doc{max-width:800px;margin:0 auto;background:#fff;box-shadow:0 1px 8px rgba(15,23,42,0.12);}
.bar-inner{max-width:800px;margin:0 auto;padding:18px 48px;}
.bar-meta{flex-shrink:0;white-space:nowrap;}
.two-col{display:grid;grid-template-columns:1fr 1fr;gap:16px;}
table{border-collapse:collapse;width:100%;}
th,td{text-align:left;}
p{margin:${paragraphMargin}px 0;}
h2{color:#1B3A5C;font-size:14px;font-weight:700;margin:28px 0 12px;padding-bottom:6px;border-bottom:1px solid #E2E8F0;letter-spacing:.3px;break-after:avoid;page-break-after:avoid;}
${blankFieldCss(editorMode)}
@media(max-width:768px){.two-col{grid-template-columns:1fr!important;}.bar-inner,.content,.titlebar{padding-left:20px!important;padding-right:20px!important;}}
${buildContractPageRule({ bottomLeft: contractNumber && `Umowa nr ${contractNumber}` })}
${CONTRACT_ORPHANS_CSS}
.content>div{break-inside:auto;page-break-inside:auto;}
@media print{body{font-size:11pt;background:#fff;}.doc{box-shadow:none;}.doc-footer{display:none;}.page-break{page-break-before:always;}}
${editorMode ? `[data-sq-section]:hover{outline:2px solid #C9A84C;outline-offset:2px;}` : ''}`
}

export const NAVY_CONTRACT_EDITOR_SCRIPT = `<script>
(function(){
  document.querySelectorAll('[data-sq-section]').forEach(function(el){
    el.addEventListener('click',function(e){
      e.stopPropagation();
      var key=el.getAttribute('data-sq-section');
      window.parent.postMessage({type:'sq:editSection',sectionKey:key},'*');
    });
  });
})();
</script>`
