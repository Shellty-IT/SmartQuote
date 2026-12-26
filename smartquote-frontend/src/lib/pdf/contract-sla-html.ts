// src/lib/pdf/contract-sla-html.ts
// HTML generator for the "Opieka IT" (SLA) contract template.
// Navy #1B3A5C / Gold #C9A84C design.
import {
    amountField,
    blank,
    clauseRef,
    countForm,
    HOURS,
    vatClause,
    YEARS,
} from './contract-text'
import {
    buildNavyContractCss,
    clauseHeading,
    NAVY_CONTRACT_EDITOR_SCRIPT,
    renderNavyFooter,
    renderNavyHeader,
    renderNavySignatures,
    sectionAttr,
    type NavyContractHtmlOptions,
} from './contract-navy-base'
import { buildHtmlDocument, escapeHtml as esc } from './html-shell'
import { withPageBreakAfter } from './section-layout'
import type { ContractSlaBlocks, SlaSectionKey } from './contract-sla-blocks'

function renderParties(b: ContractSlaBlocks, editorMode: boolean, activeSection?: string | null): string {
    const attr = sectionAttr('parties', editorMode, activeSection)
    const row = (label: string, val: string, ph: string) =>
        `<div style="margin-bottom:7px;"><span style="color:#475569;">${label}:</span> ${blank(val, ph)}</div>`
    const side = (title: string, p: typeof b.parties.provider, alias: string) => `
    <div style="border:1px solid #E2E8F0;padding:20px;">
      <div style="font-size:11px;font-weight:700;letter-spacing:1px;color:#1B3A5C;text-transform:uppercase;margin-bottom:12px;">${title}</div>
      ${row('Imię i nazwisko / Firma', p.name, 'NAZWA')}
      ${row('Adres', p.address, 'ADRES')}
      ${row('NIP', p.nip, 'NIP')}
      ${row('Email', p.email, 'EMAIL')}
      ${row('Telefon', p.phone, 'TELEFON')}
      <div style="margin-top:10px;padding-top:8px;border-top:1px solid #E2E8F0;">Zwany dalej: <strong>${alias}</strong></div>
    </div>`
    return `<div${attr}>${clauseHeading(b.sections, 'parties', 'STRONY UMOWY')}
  <div class="two-col">${side('Usługodawca', b.parties.provider, 'Usługodawcą')}${side('Usługobiorca', b.parties.client, 'Usługobiorcą')}</div>
</div>`
}

function renderSubject(b: ContractSlaBlocks, editorMode: boolean, activeSection?: string | null): string {
    const attr = sectionAttr('subject', editorMode, activeSection)
    const systemRows = b.subject.systems.map(s => `
    <tr><td style="border:1px solid #E2E8F0;padding:8px 12px;">${blank(s.name, 'NAZWA SYSTEMU')}</td><td style="border:1px solid #E2E8F0;padding:8px 12px;">${blank(s.address, 'URL / OPIS')}</td></tr>`).join('')
    return `<div${attr}>${clauseHeading(b.sections, 'subject', 'PRZEDMIOT UMOWY')}
  <p>1. Usługodawca zobowiązuje się do świadczenia usług stałej opieki technicznej IT dla Usługobiorcy, na warunkach określonych w niniejszej umowie.</p>
  <p>2. Opieka techniczna obejmuje systemy / strony / aplikacje Usługobiorcy wymienione poniżej:</p>
  <div style="margin:10px 0 10px 0;overflow-x:auto;">
    <table style="font-size:13px;">
      <thead><tr>
        <th style="background:#F8FAFC;color:#1B3A5C;padding:9px 12px;font-weight:600;border:1px solid #E2E8F0;width:42%;">System / Aplikacja</th>
        <th style="background:#F8FAFC;color:#1B3A5C;padding:9px 12px;font-weight:600;border:1px solid #E2E8F0;">Adres / Identyfikator</th>
      </tr></thead>
      <tbody>${systemRows}</tbody>
    </table>
  </div>
  <p>3. Rozszerzenie listy systemów objętych opieką wymaga pisemnego aneksu do umowy.</p>
</div>`
}

function renderPackage(b: ContractSlaBlocks, editorMode: boolean, activeSection?: string | null): string {
    const attr = sectionAttr('package', editorMode, activeSection)
    const pkg = b.package
    const row = (label: string, value: string) =>
        `<tr><td style="border:1px solid #E2E8F0;padding:8px 12px;">${label}</td><td style="border:1px solid #E2E8F0;padding:8px 12px;">${value}</td></tr>`
    return `<div${attr}>${clauseHeading(b.sections, 'package', 'PAKIET I WYNAGRODZENIE')}
  <p>1. Strony ustalają następujące warunki abonamentu:</p>
  <div style="overflow-x:auto;margin:10px 0 10px 0;">
    <table style="font-size:13px;">
      <thead><tr>
        <th style="background:#F8FAFC;color:#1B3A5C;padding:9px 12px;font-weight:600;border:1px solid #E2E8F0;width:44%;">Parametr</th>
        <th style="background:#F8FAFC;color:#1B3A5C;padding:9px 12px;font-weight:600;border:1px solid #E2E8F0;">Wartość</th>
      </tr></thead>
      <tbody>
        ${row('Wybrany pakiet', blank(pkg.packageName, 'BASIC / STANDARD / PREMIUM'))}
        ${row('Miesięczna opłata abonamentowa', `<strong>${amountField(pkg.monthlyFee)} netto</strong> ${vatClause(pkg.vatRate)}`)}
        ${row('Pula godzin wsparcia w miesiącu', blank(pkg.supportHours, 'X'))}
        ${row('Stawka za godziny ponadabonamentowe', `${amountField(pkg.extraHourRate)} netto / godz.`)}
        ${row('Godziny świadczenia usług', blank(pkg.serviceHours, 'np. pon–pt, 9:00–17:00'))}
        ${row('Dostępność w nagłych przypadkach', blank(pkg.emergencyAvailability, '24/7 dla KRYTYCZNYCH'))}
      </tbody>
    </table>
  </div>
  <p>2. Pula godzin wsparcia w miesiącu: ${blank(pkg.supportHours, 'X')} ${countForm(pkg.supportHours, HOURS)}. Niewykorzystane godziny ${blank(pkg.unusedHours, 'nie przechodzą / przechodzą')} na kolejny miesiąc.</p>
  <p>3. Opłata abonamentowa płatna jest z góry, do ${blank(pkg.paymentDay, 'X')} dnia każdego miesiąca, przelewem na konto: <span class="nowrap">${blank(pkg.accountNumber, 'NUMER KONTA')}</span></p>
  <p>4. Termin płatności faktury: ${blank(pkg.paymentTermDays, 'X')} dni od wystawienia.</p>
  <p>5. W przypadku opóźnienia w płatności Usługodawca ma prawo do naliczania odsetek ustawowych oraz zawieszenia świadczenia usług do czasu uregulowania zaległości.</p>
  <p>6. Usługodawca ma prawo do zmiany wysokości wynagrodzenia z ${blank(pkg.priceNoticeMonths, 'X')}-miesięcznym wyprzedzeniem, w formie pisemnej.</p>
</div>`
}

function renderServices(b: ContractSlaBlocks, editorMode: boolean, activeSection?: string | null): string {
    const attr = sectionAttr('services', editorMode, activeSection)
    const includedItems = b.services.included.map(s => `<li>${esc(s)}</li>`).join('')
    const excludedItems = b.services.excluded.map(s => `<li>${esc(s)}</li>`).join('')
    return `<div${attr}>${clauseHeading(b.sections, 'services', 'KATALOG USŁUG OBJĘTYCH OPIEKĄ')}
  <p>1. W ramach abonamentu Usługodawca świadczy następujące usługi:</p>
  <ul style="margin:6px 0 6px 20px;padding:0;font-size:13px;line-height:1.75;">${includedItems}</ul>
  <p>2. Usługi poza katalogiem realizowane są jako osobne zlecenia, wyceniane według stawki ${amountField(b.services.hourRate)} netto / godzina lub na podstawie oddzielnej oferty:</p>
  <ul style="margin:6px 0 6px 20px;padding:0;font-size:13px;line-height:1.75;">${excludedItems}</ul>
</div>`
}

function renderPriorities(b: ContractSlaBlocks, editorMode: boolean, activeSection?: string | null): string {
    const attr = sectionAttr('priorities', editorMode, activeSection)
    const pRows = b.priorities.priorities.map(p => `
    <tr>
      <td class="nowrap" style="border:1px solid #E2E8F0;padding:8px 10px;"><span style="display:inline-block;width:12px;height:12px;border-radius:50%;background:${esc(p.color)};margin-right:8px;vertical-align:middle;"></span><strong>${esc(p.priority)}</strong></td>
      <td style="border:1px solid #E2E8F0;padding:8px 10px;">${esc(p.definition)}</td>
      <td style="border:1px solid #E2E8F0;padding:8px 10px;">${esc(p.reactionTime)}</td>
      <td style="border:1px solid #E2E8F0;padding:8px 10px;">${esc(p.resolutionTime)}</td>
    </tr>`).join('')
    return `<div${attr}>${clauseHeading(b.sections, 'priorities', 'PRIORYTETY I CZASY REAKCJI')}
  <p>1. Zgłoszenia klasyfikowane są według następujących priorytetów:</p>
  <div style="overflow-x:auto;margin:10px 0;">
    <table style="font-size:12.5px;">
      <thead><tr style="background:#1B3A5C;color:#fff;">
        <th style="padding:9px 10px;border:1px solid #1B3A5C;">Priorytet</th>
        <th style="padding:9px 10px;border:1px solid #1B3A5C;">Definicja</th>
        <th style="padding:9px 10px;border:1px solid #1B3A5C;">Czas reakcji</th>
        <th style="padding:9px 10px;border:1px solid #1B3A5C;">Cel rozwiązania</th>
      </tr></thead>
      <tbody>${pRows}</tbody>
    </table>
  </div>
  <p>2. Przez czas reakcji rozumie się czas od otrzymania zgłoszenia do potwierdzenia jego przyjęcia i rozpoczęcia diagnozy.</p>
  <p>3. Czasy reakcji dotyczą godzin świadczenia usług określonych w ${clauseRef(b.sections, 'package', 'niniejszej umowie', ' ust. 1')}, chyba że umowa przewiduje inaczej dla priorytetów KRYTYCZNYCH.</p>
  <p>4. Usługodawca dołoży wszelkich starań aby dotrzymać czasów rozwiązania, jednak nie gwarantuje ich w przypadkach zależnych od czynników zewnętrznych.</p>
</div>`
}

function renderIncidents(b: ContractSlaBlocks, editorMode: boolean, activeSection?: string | null): string {
    const attr = sectionAttr('incidents', editorMode, activeSection)
    return `<div${attr}>${clauseHeading(b.sections, 'incidents', 'ZGŁASZANIE I OBSŁUGA AWARII')}
  <p>1. Zgłoszenia przyjmowane są następującymi kanałami:</p>
  <ul style="margin:6px 0 6px 20px;padding:0;font-size:13px;line-height:1.75;">
    <li>Email: ${blank(b.incidents.email || b.parties.provider.email, 'EMAIL')} — dla wszystkich priorytetów</li>
    <li>Telefon: ${blank(b.incidents.phone || b.parties.provider.phone, 'TELEFON')} — wyłącznie dla priorytetów KRYTYCZNYCH i WYSOKICH</li>
    ${b.incidents.ticketSystem ? `<li>System ticketowy: ${esc(b.incidents.ticketSystem)}</li>` : ''}
  </ul>
  <p>2. Każde zgłoszenie powinno zawierać: opis problemu, priorytet (wg klasyfikacji z ${clauseRef(b.sections, 'priorities', 'niniejszej umowy')}), zrzuty ekranu lub logi (jeśli dostępne).</p>
  <p>3. Usługodawca potwierdzi odbiór zgłoszenia w czasie określonym w ${clauseRef(b.sections, 'priorities', 'niniejszej umowie')} i przypisze mu numer referencyjny.</p>
  <p>4. Usługodawca poinformuje Usługobiorcę o postępach w rozwiązywaniu zgłoszenia oraz o przewidywanym czasie naprawy.</p>
  <p>5. Po rozwiązaniu zgłoszenia Usługodawca powiadomi Usługobiorcę — brak sprzeciwu Usługobiorcy w ciągu ${blank(b.incidents.closureWorkDays, 'X')} dni roboczych oznacza akceptację rozwiązania.</p>
</div>`
}

function renderObligations(b: ContractSlaBlocks, editorMode: boolean, activeSection?: string | null): string {
    const attr = sectionAttr('obligations', editorMode, activeSection)
    return `<div${attr}>${clauseHeading(b.sections, 'obligations', 'OBOWIĄZKI USŁUGOBIORCY')}
  <p>1. Usługobiorca zobowiązuje się do:</p>
  <ul style="margin:6px 0 6px 20px;padding:0;font-size:13px;line-height:1.75;">
    <li>Terminowego regulowania opłat abonamentowych</li>
    <li>Przekazania Usługodawcy niezbędnych danych dostępowych do systemów objętych opieką</li>
    <li>Niezwłocznego informowania Usługodawcy o planowanych zmianach w systemach mogących wpłynąć na ich działanie</li>
    <li>Nieudostępniania danych dostępowych przekazanych przez Usługodawcę osobom trzecim bez jego zgody</li>
    <li>Wyznaczenia osoby odpowiedzialnej za kontakt z Usługodawcą</li>
    <li>Udzielania odpowiedzi na pytania Usługodawcy w terminie ${blank(b.obligations.responseDays, 'X')} dni roboczych</li>
  </ul>
  <p>2. Usługobiorca przyjmuje do wiadomości że samodzielne lub zlecone osobom trzecim ingerencje w systemy objęte opieką bez wiedzy Usługodawcy mogą skutkować wyłączeniem gwarancji SLA dla dotkniętych elementów.</p>
</div>`
}

function renderReporting(b: ContractSlaBlocks, editorMode: boolean, activeSection?: string | null): string {
    const attr = sectionAttr('reporting', editorMode, activeSection)
    return `<div${attr}>${clauseHeading(b.sections, 'reporting', 'RAPORTOWANIE')}
  <p>1. Usługodawca będzie przekazywał Usługobiorcy miesięczny raport zawierający:</p>
  <ul style="margin:6px 0 6px 20px;padding:0;font-size:13px;line-height:1.75;">
    <li>Wykaz obsłużonych zgłoszeń z czasami reakcji i rozwiązania</li>
    <li>Wykorzystanie puli godzin</li>
    <li>Wykonane aktualizacje i kopie zapasowe</li>
    <li>Status monitorowanych systemów — dostępność</li>
    <li>Rekomendacje techniczne na kolejny okres</li>
  </ul>
  <p>2. Raport przekazywany jest do ${blank(b.reporting.reportDay, 'X')} dnia miesiąca następującego po miesiącu rozliczeniowym, na adres email: ${blank(b.reporting.reportEmail || b.parties.client.email, 'EMAIL USŁUGOBIORCY')}</p>
</div>`
}

function renderConfidentiality(b: ContractSlaBlocks, editorMode: boolean, activeSection?: string | null): string {
    const attr = sectionAttr('confidentiality', editorMode, activeSection)
    return `<div${attr}>${clauseHeading(b.sections, 'confidentiality', 'POUFNOŚĆ I DANE OSOBOWE')}
  <p>1. Strony zobowiązują się do zachowania poufności wszelkich informacji uzyskanych w trakcie realizacji umowy.</p>
  <p>2. Obowiązek poufności obowiązuje przez czas umowy oraz ${blank(b.confidentiality.years, 'X')} ${countForm(b.confidentiality.years, YEARS)} po jej zakończeniu.</p>
  <p>3. Usługodawca może mieć dostęp do danych osobowych przetwarzanych przez systemy Usługobiorcy wyłącznie w zakresie niezbędnym do świadczenia usług. Jeśli zakres dostępu tego wymaga, Strony zawrą odrębną umowę powierzenia przetwarzania danych osobowych.</p>
</div>`
}

function renderLiability(b: ContractSlaBlocks, editorMode: boolean, activeSection?: string | null): string {
    const attr = sectionAttr('liability', editorMode, activeSection)
    return `<div${attr}>${clauseHeading(b.sections, 'liability', 'ODPOWIEDZIALNOŚĆ')}
  <p>1. Usługodawca ponosi odpowiedzialność za szkody wynikające bezpośrednio z nienależytego świadczenia usług objętych niniejszą umową.</p>
  <p>2. Usługodawca nie ponosi odpowiedzialności za:</p>
  <ul style="margin:6px 0 6px 20px;padding:0;font-size:13px;line-height:1.75;">
    <li>Awarie infrastruktury serwerowej niezależne od Usługodawcy</li>
    <li>Szkody wynikające z działań Usługobiorcy lub osób trzecich</li>
    <li>Utratę danych wynikającą z przyczyn leżących poza kontrolą Usługodawcy</li>
    <li>Niedostępność usług zewnętrznych (płatności, API, integracje)</li>
  </ul>
  <p>3. Łączna odpowiedzialność Usługodawcy ograniczona jest do wysokości wynagrodzenia miesięcznego z ${clauseRef(b.sections, 'package', 'niniejszej umowy')}.</p>
</div>`
}

function renderTermination(b: ContractSlaBlocks, editorMode: boolean, activeSection?: string | null): string {
    const attr = sectionAttr('termination', editorMode, activeSection)
    return `<div${attr}>${clauseHeading(b.sections, 'termination', 'CZAS TRWANIA I ROZWIĄZANIE UMOWY')}
  <p>1. Umowa zawarta jest na czas nieokreślony, ze skutkiem od dnia ${blank(b.termination.startDate, 'DATA STARTU')}.</p>
  <p>2. Każda ze Stron może wypowiedzieć umowę z zachowaniem ${blank(b.termination.noticeMonths, 'X')}-miesięcznego okresu wypowiedzenia, w formie pisemnej, ze skutkiem na koniec miesiąca kalendarzowego.</p>
  <p>3. Usługodawca może rozwiązać umowę ze skutkiem natychmiastowym w przypadku:</p>
  <ul style="margin:6px 0 6px 20px;padding:0;font-size:13px;line-height:1.75;">
    <li>Opóźnienia w płatności abonamentu przekraczającego ${blank(b.termination.immediatePaymentDays, 'X')} dni</li>
    <li>Rażącego naruszenia warunków umowy przez Usługobiorcę</li>
  </ul>
  <p>4. Po rozwiązaniu umowy Usługodawca przekaże Usługobiorcy wszystkie dane dostępowe do systemów oraz usunie ze swoich urządzeń wszelkie dane poufne Usługobiorcy w terminie ${blank(b.termination.handoverDays, 'X')} dni.</p>
</div>`
}

function renderGeneral(b: ContractSlaBlocks, editorMode: boolean, activeSection?: string | null): string {
    const attr = sectionAttr('general', editorMode, activeSection)
    return `<div${attr}>${clauseHeading(b.sections, 'general', 'POSTANOWIENIA KOŃCOWE')}
  <p>1. W sprawach nieuregulowanych stosuje się Kodeks Cywilny.</p>
  <p>2. Zmiany umowy wymagają formy pisemnej pod rygorem nieważności.</p>
  <p>3. Spory rozstrzygane będą przez sąd właściwy dla siedziby Usługodawcy.</p>
  <p>4. Umowę sporządzono w dwóch jednobrzmiących egzemplarzach.</p>
</div>`
}

function renderSection(
    key: SlaSectionKey,
    b: ContractSlaBlocks,
    editorMode: boolean,
    activeSection?: string | null,
): string {
    switch (key) {
        case 'parties': return renderParties(b, editorMode, activeSection)
        case 'subject': return renderSubject(b, editorMode, activeSection)
        case 'package': return renderPackage(b, editorMode, activeSection)
        case 'services': return renderServices(b, editorMode, activeSection)
        case 'priorities': return renderPriorities(b, editorMode, activeSection)
        case 'incidents': return renderIncidents(b, editorMode, activeSection)
        case 'obligations': return renderObligations(b, editorMode, activeSection)
        case 'reporting': return renderReporting(b, editorMode, activeSection)
        case 'confidentiality': return renderConfidentiality(b, editorMode, activeSection)
        case 'liability': return renderLiability(b, editorMode, activeSection)
        case 'termination': return renderTermination(b, editorMode, activeSection)
        case 'general': return renderGeneral(b, editorMode, activeSection)
        default: return ''
    }
}

export function buildContractSlaHtml(
    blocks: ContractSlaBlocks,
    options: NavyContractHtmlOptions = {},
): string {
    const { editorMode = false, zoom = 1.0, activeSection = null } = options
    const b = blocks
    const headerAttr = editorMode ? ` data-sq-section="header" style="cursor:pointer;"` : ''
    const sigAttr = editorMode ? ` data-sq-section="signatures" style="cursor:pointer;border-radius:4px;"` : ''

    const { provider, client } = b.parties
    const header = renderNavyHeader(b.header, {
        title: 'UMOWA O ŚWIADCZENIE USŁUG OPIEKI TECHNICZNEJ IT',
        companyName: provider.name,
        editorMode,
    })
    const signatures = renderNavySignatures([
        { role: 'Usługodawca', name: b.signatures.providerName || provider.name, date: b.signatures.providerDate },
        { role: 'Usługobiorca', name: b.signatures.clientName || client.name, date: b.signatures.clientDate },
    ])

    const sectionsHtml = b.sections.map(key => withPageBreakAfter(
        renderSection(key, b, editorMode, activeSection),
        b.pageBreakAfter.includes(key),
    )).join('\n')

    return buildHtmlDocument({
        title: 'Umowa IT — Opieka SLA',
        css: buildNavyContractCss({ editorMode, zoom, contractNumber: b.header.contractNumber }),
        body: `<div class="doc">
  ${withPageBreakAfter(`<div${headerAttr}>${header}</div>`, b.pageBreakAfter.includes('header'))}
  <div class="content" style="padding:24px 48px 40px;">
    ${sectionsHtml}
    <div${sigAttr}>${signatures}</div>
  </div>
  ${renderNavyFooter(b.header, [provider.name, provider.email, provider.phone])}
</div>
${editorMode ? NAVY_CONTRACT_EDITOR_SCRIPT : ''}`,
    })
}
