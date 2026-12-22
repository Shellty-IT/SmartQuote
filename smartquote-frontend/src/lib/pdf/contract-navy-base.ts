import { buildContractPageRule, CONTRACT_ORPHANS_CSS, escapeHtml as esc, safeImageSrc } from './html-shell'

export interface NavyContractHtmlOptions {
    editorMode?: boolean
    zoom?: number
    activeSection?: string | null
}

export function blank(val: string | undefined | null, label: string): string {
    const v = (val ?? '').trim()
    return v
        ? `<span>${esc(v)}</span>`
        : `<span style="color:inherit;font-weight:500;">${esc(label)}</span>`
}

export function sectionAttr(key: string, editorMode: boolean, activeSection?: string | null): string {
    if (!editorMode) return ''
    const isActive = activeSection === key
    return ` data-sq-section="${key}" style="cursor:pointer;border-radius:4px;${isActive ? 'outline:2px solid #C9A84C;outline-offset:2px;' : ''}"`
}

export function renderLogo({ logoUrl, logoDarkUrl }: { logoUrl: string; logoDarkUrl: string }): string {
    const src = safeImageSrc(logoDarkUrl || logoUrl)
    return src
        ? `<img src="${src}" alt="Logo firmy" style="display:block;max-width:120px;max-height:48px;object-fit:contain;object-position:left center;" />`
        : `<div style="width:68px;height:40px;border:1px solid rgba(201,168,76,.6);display:flex;align-items:center;justify-content:center;color:#C9A84C;font-size:10px;font-weight:600;letter-spacing:2px;">LOGO</div>`
}

export function buildNavyContractCss(editorMode: boolean, zoom: number, paragraphMargin = 6): string {
    return `*{box-sizing:border-box;}
html,body{margin:0;padding:0;}
body{background:#EEF1F5;font-family:'Source Sans 3',system-ui,sans-serif;color:#0F172A;font-size:${zoom < 0.8 ? 13 : 13.5}px;line-height:1.65;-webkit-font-smoothing:antialiased;}
.doc{max-width:800px;margin:0 auto;background:#fff;box-shadow:0 1px 8px rgba(15,23,42,0.12);}
.bar-inner{max-width:800px;margin:0 auto;padding:18px 48px;}
.two-col{display:grid;grid-template-columns:1fr 1fr;gap:16px;}
table{border-collapse:collapse;width:100%;}
th,td{text-align:left;}
p{margin:${paragraphMargin}px 0;}
@media(max-width:768px){.two-col{grid-template-columns:1fr!important;}.bar-inner,.content,.titlebar{padding-left:20px!important;padding-right:20px!important;}}
${buildContractPageRule()}
${CONTRACT_ORPHANS_CSS}
.content>div{break-inside:auto;page-break-inside:auto;}
h2{break-after:avoid;page-break-after:avoid;}
@media print{body{font-size:11pt;background:#fff;}.doc{box-shadow:none;}.page-break{page-break-before:always;}}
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
