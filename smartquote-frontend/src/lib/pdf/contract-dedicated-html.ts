// src/lib/pdf/contract-dedicated-html.ts
// HTML generator for the "System dedykowany" contract template.
// Navy #1B3A5C / Gold #C9A84C design — same as services template.
import {
    amountField,
    blank,
    clauseRef,
    countForm,
    HOURS,
    instalmentFields,
    totalWordsClause,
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
import type { ContractDedicatedBlocks, DedicatedSectionKey } from './contract-dedicated-blocks'

// ── Section renderers ─────────────────────────────────────────────────────────

function renderParties(b: ContractDedicatedBlocks, editorMode: boolean, activeSection?: string | null): string {
    const attr = sectionAttr('parties', editorMode, activeSection)
    const { contractor: c, client: cl } = b.parties
    const row = (label: string, val: string, ph: string) =>
        `<div style="margin-bottom:7px;"><span style="color:#475569;">${label}:</span> ${blank(val, ph)}</div>`
    return `
<div${attr}>
  ${clauseHeading(b.sections, 'parties', 'STRONY UMOWY')}
  <div class="two-col">
    <div style="border:1px solid #E2E8F0;padding:20px;">
      <div style="font-size:11px;font-weight:700;letter-spacing:1px;color:#1B3A5C;text-transform:uppercase;margin-bottom:12px;">Wykonawca</div>
      ${row('Imię i nazwisko / Firma', c.name, 'NAZWA')}
      ${row('Adres', c.address, 'ADRES')}
      ${row('NIP', c.nip, 'NIP')}
      ${row('Email', c.email, 'EMAIL')}
      <div style="margin-top:10px;">Zwany dalej: <strong>Wykonawcą</strong></div>
    </div>
    <div style="border:1px solid #E2E8F0;padding:20px;">
      <div style="font-size:11px;font-weight:700;letter-spacing:1px;color:#1B3A5C;text-transform:uppercase;margin-bottom:12px;">Zamawiający</div>
      ${row('Imię i nazwisko / Firma', cl.name, 'NAZWA')}
      ${row('Adres', cl.address, 'ADRES')}
      ${row('NIP', cl.nip, 'NIP')}
      ${row('Email', cl.email, 'EMAIL')}
      <div style="margin-top:10px;">Zwany dalej: <strong>Zamawiającym</strong></div>
    </div>
  </div>
</div>`
}

function renderSubject(b: ContractDedicatedBlocks, editorMode: boolean, activeSection?: string | null): string {
    const attr = sectionAttr('subject', editorMode, activeSection)
    const s = b.subject
    return `
<div${attr}>
  ${clauseHeading(b.sections, 'subject', 'PRZEDMIOT UMOWY')}
  <ol style="margin:0;padding-left:20px;font-size:13px;line-height:1.75;color:#0F172A;">
    <li>Wykonawca zobowiązuje się do zaprojektowania i wykonania dedykowanego systemu informatycznego zgodnie z zakresem określonym w ${clauseRef(b.sections, 'phases', 'niniejszej umowie')} oraz Specyfikacją Techniczną stanowiącą Załącznik nr 1.</li>
    <li>Nazwa systemu: ${blank(s.systemName, 'NAZWA SYSTEMU')}</li>
    <li>Cel systemu: ${blank(s.goal, 'np. system zarządzania zamówieniami / platforma B2B')}</li>
    <li>Technologia realizacji: ${blank(s.technology, 'np. React + Node.js / Laravel + Vue')}</li>
    <li>System będzie dostępny jako: ${blank(s.accessType, 'aplikacja webowa / API / inne')}</li>
    <li>Środowiska: Wykonawca dostarczy system w środowiskach: testowym (staging) oraz produkcyjnym.</li>
  </ol>
</div>`
}

function renderPhases(b: ContractDedicatedBlocks, editorMode: boolean, activeSection?: string | null): string {
    const attr = sectionAttr('phases', editorMode, activeSection)
    const phaseRows = b.phases.phases.map((p, i) => `
    <tr style="border-bottom:1px solid #E2E8F0;">
      <td style="padding:9px 10px;font-weight:600;">${i + 1}</td>
      <td style="padding:9px 10px;">${esc(p.name)}</td>
      <td style="padding:9px 10px;">${esc(p.description) || '<span style="color:#94A3B8;">—</span>'}</td>
      <td style="padding:9px 10px;">${blank(p.date, 'DATA')}</td>
    </tr>`).join('')
    const exclusionItems = b.phases.exclusions.map(e => `<li>${esc(e)}</li>`).join('')
    return `
<div${attr}>
  ${clauseHeading(b.sections, 'phases', 'ZAKRES PRAC I ETAPY')}
  <ol style="margin:0;padding-left:20px;font-size:13px;line-height:1.75;color:#0F172A;"><li>Realizacja przedmiotu umowy podzielona jest na następujące etapy:</li></ol>
  <div style="overflow-x:auto;margin:12px 0 4px;">
    <table style="font-size:12px;">
      <thead><tr style="background:#1B3A5C;color:#fff;">
        <th style="padding:9px 10px;width:48px;">Etap</th>
        <th style="padding:9px 10px;width:160px;">Nazwa</th>
        <th style="padding:9px 10px;">Opis / Deliverable</th>
        <th style="padding:9px 10px;width:100px;">Termin</th>
      </tr></thead>
      <tbody>${phaseRows}</tbody>
    </table>
  </div>
  <ol start="2" style="margin:12px 0 0;padding-left:20px;font-size:13px;line-height:1.75;color:#0F172A;">
    <li>Szczegółowy opis funkcjonalności każdego etapu zawarty jest w Specyfikacji Technicznej (Załącznik nr 1).</li>
    <li>Zakres prac nie obejmuje: <ol type="a" style="margin:6px 0 0;padding-left:20px;">${exclusionItems}</ol></li>
    <li>Wszelkie prace wykraczające poza zakres Specyfikacji Technicznej wymagają pisemnego aneksu do umowy i odrębnej wyceny.</li>
  </ol>
</div>`
}

function renderSpec(b: ContractDedicatedBlocks, editorMode: boolean, activeSection?: string | null): string {
    const attr = sectionAttr('spec', editorMode, activeSection)
    return `
<div${attr}>
  ${clauseHeading(b.sections, 'spec', 'SPECYFIKACJA TECHNICZNA')}
  <ol style="margin:0;padding-left:20px;font-size:13px;line-height:1.75;color:#0F172A;">
    <li>Specyfikacja Techniczna zostanie przygotowana przez Wykonawcę w terminie określonym w ${clauseRef(b.sections, 'phases', 'harmonogramie', ' ust. 1')} (Etap 1) i przedłożona Zamawiającemu do zatwierdzenia.</li>
    <li>Zamawiający zobowiązuje się do weryfikacji i zatwierdzenia Specyfikacji Technicznej lub zgłoszenia uwag w terminie ${blank(b.spec.approvalDays, 'X')} dni roboczych od jej otrzymania.</li>
    <li>Zatwierdzona przez obie Strony Specyfikacja Techniczna stanowi Załącznik nr 1 do niniejszej umowy i jest jej integralną częścią.</li>
    <li>Zmiany w Specyfikacji Technicznej po jej zatwierdzeniu wymagają pisemnego aneksu do umowy i mogą wpłynąć na termin realizacji oraz wynagrodzenie.</li>
    <li>Brak zatwierdzenia Specyfikacji Technicznej lub zgłoszenia uwag w terminie, o którym mowa w ust. 2, oznacza jej akceptację.</li>
  </ol>
</div>`
}

function renderObligations(b: ContractDedicatedBlocks, editorMode: boolean, activeSection?: string | null): string {
    const attr = sectionAttr('obligations', editorMode, activeSection)
    return `
<div${attr}>
  ${clauseHeading(b.sections, 'obligations', 'OBOWIĄZKI ZAMAWIAJĄCEGO')}
  <ol style="margin:0;padding-left:20px;font-size:13px;line-height:1.75;color:#0F172A;">
    <li>Zamawiający zobowiązuje się do:
      <ol type="a" style="margin:6px 0 0;padding-left:20px;">
        <li>Aktywnego udziału w procesie zbierania wymagań — dostępności do konsultacji w terminie ${blank(b.obligations.availabilityDays, 'X')} dni roboczych od wezwania</li>
        <li>Dostarczenia niezbędnych materiałów (logotyp, treści, dane) w terminach uzgodnionych z Wykonawcą</li>
        <li>Terminowego zatwierdzania deliverables każdego etapu</li>
        <li>Zapewnienia środowiska serwerowego przed etapem wdrożenia — zgodnie ze specyfikacją wymagań technicznych</li>
        <li>Wyznaczenia osoby odpowiedzialnej za kontakt z Wykonawcą</li>
        <li>Udzielania odpowiedzi na pytania Wykonawcy w terminie ${blank(b.obligations.responseDays, 'X')} dni roboczych</li>
      </ol>
    </li>
    <li>Niedopełnienie obowiązków określonych w ust. 1 może skutkować przesunięciem terminu realizacji proporcjonalnie do czasu opóźnienia.</li>
  </ol>
</div>`
}

function renderTimeline(b: ContractDedicatedBlocks, editorMode: boolean, activeSection?: string | null): string {
    const attr = sectionAttr('timeline', editorMode, activeSection)
    const obligationsRef = clauseRef(b.sections, 'obligations', '')
    return `
<div${attr}>
  ${clauseHeading(b.sections, 'timeline', 'TERMINY REALIZACJI')}
  <ol style="margin:0;padding-left:20px;font-size:13px;line-height:1.75;color:#0F172A;">
    <li>Termin rozpoczęcia prac: ${blank(b.timeline.startDate, 'DATA')} lub w ciągu ${blank(b.timeline.startDays, 'X')} dni od podpisania umowy i zaksięgowania zaliczki.</li>
    <li>Termin zakończenia i odbioru końcowego: ${blank(b.timeline.endDate, 'DATA')}</li>
    <li>Szczegółowe terminy etapów określone są w ${clauseRef(b.sections, 'phases', 'harmonogramie', ' ust. 1')}.</li>
    <li>Termin może ulec zmianie w przypadku: niedopełnienia obowiązków przez Zamawiającego${obligationsRef && ` (${obligationsRef})`}, zmian zakresu wymagających aneksu lub działania siły wyższej.</li>
    <li>O każdym przesunięciu terminu Wykonawca poinformuje Zamawiającego niezwłocznie w formie pisemnej.</li>
  </ol>
</div>`
}

function renderPayment(b: ContractDedicatedBlocks, editorMode: boolean, activeSection?: string | null): string {
    const attr = sectionAttr('payment', editorMode, activeSection)
    const amounts = instalmentFields(b.payment.payments, b.payment.totalNet)
    const rows = b.payment.payments.map((p, i) => `
    <tr style="border-bottom:1px solid #E2E8F0;">
      <td style="padding:9px 10px;font-weight:600;">${esc(p.name)}</td>
      <td style="padding:9px 10px;">${esc(p.condition)}</td>
      <td style="padding:9px 10px;">${amounts[i]}</td>
      <td style="padding:9px 10px;">${blank(p.percent, 'X')}%</td>
    </tr>`).join('')
    return `
<div${attr}>
  ${clauseHeading(b.sections, 'payment', 'WYNAGRODZENIE I PŁATNOŚCI')}
  <ol style="margin:0;padding-left:20px;font-size:13px;line-height:1.75;color:#0F172A;">
    <li>Wynagrodzenie za wykonanie przedmiotu umowy wynosi: <strong>${amountField(b.payment.totalNet)} netto</strong>${totalWordsClause(b.payment.totalNet, b.payment.totalWords, editorMode)} ${vatClause(b.payment.vatRate)}.</li>
    <li>Wynagrodzenie płatne jest etapami, po zatwierdzeniu deliverable każdego etapu:</li>
  </ol>
  <div style="overflow-x:auto;margin:12px 0 4px;">
    <table style="font-size:12px;">
      <thead><tr style="background:#1B3A5C;color:#fff;">
        <th style="padding:9px 10px;width:130px;">Płatność</th>
        <th style="padding:9px 10px;">Etap / Warunek</th>
        <th style="padding:9px 10px;width:110px;">Kwota netto</th>
        <th style="padding:9px 10px;width:80px;">%</th>
      </tr></thead>
      <tbody>${rows}</tbody>
    </table>
  </div>
  <ol start="3" style="margin:12px 0 0;padding-left:20px;font-size:13px;line-height:1.75;color:#0F172A;">
    <li>Płatności przelewem na konto: <span class="nowrap">${blank(b.payment.accountNumber, 'NUMER KONTA')}</span></li>
    <li>Termin płatności faktury: ${blank(b.payment.paymentDays, 'X')} dni od wystawienia.</li>
    <li>Uruchomienie systemu na środowisku produkcyjnym nastąpi po zaksięgowaniu pełnego wynagrodzenia.</li>
    <li>W przypadku opóźnienia w płatności Wykonawca ma prawo do naliczania odsetek ustawowych i wstrzymania prac.</li>
  </ol>
</div>`
}

function renderScopeCreep(b: ContractDedicatedBlocks, editorMode: boolean, activeSection?: string | null): string {
    const attr = sectionAttr('scopeCreep', editorMode, activeSection)
    return `
<div${attr}>
  ${clauseHeading(b.sections, 'scopeCreep', 'ZMIANY ZAKRESU (SCOPE CREEP)')}
  <ol style="margin:0;padding-left:20px;font-size:13px;line-height:1.75;color:#0F172A;">
    <li>Wszelkie zmiany zakresu systemu wykraczające poza zatwierdzoną Specyfikację Techniczną wymagają pisemnego aneksu do umowy, podpisanego przez obie Strony.</li>
    <li>Wykonawca wyceni każdą zmianę zakresu w terminie ${blank(b.scopeCreep.evaluationDays, 'X')} dni roboczych od jej zgłoszenia.</li>
    <li>Aneks określa: opis zmiany, wpływ na harmonogram, dodatkowe wynagrodzenie.</li>
    <li>Prace związane ze zmianą zakresu rozpoczną się dopiero po podpisaniu aneksu i — jeśli dotyczy — zaksięgowaniu zaliczki na poczet dodatkowego wynagrodzenia.</li>
    <li>Drobne zmiany nieprzekraczające łącznie ${blank(b.scopeCreep.freeHoursLimit, 'X')} godzin pracy realizowane są bez aneksu, w ramach wynagrodzenia z ${clauseRef(b.sections, 'payment', 'niniejszej umowy')}.</li>
  </ol>
</div>`
}

function renderAcceptance(b: ContractDedicatedBlocks, editorMode: boolean, activeSection?: string | null): string {
    const attr = sectionAttr('acceptance', editorMode, activeSection)
    return `
<div${attr}>
  ${clauseHeading(b.sections, 'acceptance', 'ODBIORY ETAPOWE I ODBIÓR KOŃCOWY')}
  <ol style="margin:0;padding-left:20px;font-size:13px;line-height:1.75;color:#0F172A;">
    <li>Po zakończeniu każdego etapu Wykonawca powiadomi Zamawiającego o gotowości deliverable do odbioru.</li>
    <li>Zamawiający zobowiązuje się do weryfikacji i zgłoszenia uwag w terminie ${blank(b.acceptance.reviewDays, 'X')} dni roboczych od powiadomienia.</li>
    <li>Brak zgłoszenia uwag w terminie oznacza akceptację etapu i upoważnia Wykonawcę do wystawienia faktury za dany etap.</li>
    <li>Odbiór końcowy następuje po uruchomieniu systemu na środowisku stagingowym i potwierdzeniu przez Zamawiającego poprawności działania wszystkich funkcjonalności.</li>
    <li>Po zaksięgowaniu płatności końcowej Wykonawca:
      <ol type="a" style="margin:6px 0 0;padding-left:20px;">
        <li>Uruchomi system na środowisku produkcyjnym</li>
        <li>Przekaże repozytorium Git z pełnym kodem źródłowym</li>
        <li>Przekaże dokumentację techniczną i użytkową</li>
        <li>Przekaże wszystkie dane dostępowe (serwer, baza danych, panel admina)</li>
        <li>Przeprowadzi szkolenie użytkowników — ${blank(b.acceptance.trainingHours, 'X')} ${countForm(b.acceptance.trainingHours, HOURS)}</li>
      </ol>
    </li>
  </ol>
</div>`
}

function renderInfrastructure(b: ContractDedicatedBlocks, editorMode: boolean, activeSection?: string | null): string {
    const attr = sectionAttr('infrastructure', editorMode, activeSection)
    return `
<div${attr}>
  ${clauseHeading(b.sections, 'infrastructure', 'INFRASTRUKTURA I ŚRODOWISKA')}
  <ol style="margin:0;padding-left:20px;font-size:13px;line-height:1.75;color:#0F172A;">
    <li>Wykonawca zapewni środowisko stagingowe na czas realizacji projektu.</li>
    <li>Środowisko produkcyjne zapewnia ${blank(b.infrastructure.productionProvider, 'Wykonawca / Zamawiający')} zgodnie z wymaganiami technicznymi określonymi w Specyfikacji Technicznej.</li>
    <li>Zamawiający zobowiązuje się do zapewnienia serwera spełniającego wymagania techniczne przed etapem wdrożenia i przekazania Wykonawcy niezbędnych danych dostępowych.</li>
    <li>Koszty licencji na oprogramowanie zewnętrzne, API i usługi chmurowe po dacie odbioru ponosi Zamawiający.</li>
  </ol>
</div>`
}

function renderGdpr(b: ContractDedicatedBlocks, editorMode: boolean, activeSection?: string | null): string {
    const attr = sectionAttr('gdpr', editorMode, activeSection)
    return `
<div${attr}>
  ${clauseHeading(b.sections, 'gdpr', 'DANE OSOBOWE I RODO')}
  <ol style="margin:0;padding-left:20px;font-size:13px;line-height:1.75;color:#0F172A;">
    <li>Administratorem danych osobowych przetwarzanych w systemie jest Zamawiający.</li>
    <li>Zamawiający odpowiada za wdrożenie odpowiednich środków ochrony danych osobowych zgodnie z RODO.</li>
    <li>Jeżeli Wykonawca będzie miał dostęp do danych osobowych Zamawiającego w trakcie realizacji umowy, Strony zawrą odrębną umowę powierzenia przetwarzania danych osobowych.</li>
    ${b.gdpr.note ? `<li>${esc(b.gdpr.note)}</li>` : ''}
  </ol>
</div>`
}

function renderCopyright(b: ContractDedicatedBlocks, editorMode: boolean, activeSection?: string | null): string {
    const attr = sectionAttr('copyright', editorMode, activeSection)
    return `
<div${attr}>
  ${clauseHeading(b.sections, 'copyright', 'PRAWA AUTORSKIE')}
  <ol style="margin:0;padding-left:20px;font-size:13px;line-height:1.75;color:#0F172A;">
    <li>Z chwilą zaksięgowania pełnego wynagrodzenia Wykonawca przenosi na Zamawiającego autorskie prawa majątkowe do wykonanego systemu, w tym do kodu źródłowego, projektu graficznego i dokumentacji, na polach eksploatacji: utrwalanie, zwielokrotnianie, modyfikowanie, rozpowszechnianie, publiczne udostępnianie.</li>
    <li>Przeniesienie praw nie obejmuje elementów objętych licencjami osób trzecich (biblioteki open-source, frameworki, komponenty zewnętrzne).</li>
    <li>Do czasu pełnej zapłaty wszelkie prawa do wykonanej pracy pozostają przy Wykonawcy.</li>
    <li>Zamawiający ma prawo do dalszego rozwijania systemu — samodzielnie lub przez osoby trzecie — po jego odbiorze.</li>
    <li>Wykonawca ma prawo umieścić informację o realizacji systemu w swoim portfolio.</li>
  </ol>
</div>`
}

function renderConfidentiality(b: ContractDedicatedBlocks, editorMode: boolean, activeSection?: string | null): string {
    const attr = sectionAttr('confidentiality', editorMode, activeSection)
    return `
<div${attr}>
  ${clauseHeading(b.sections, 'confidentiality', 'POUFNOŚĆ')}
  <ol style="margin:0;padding-left:20px;font-size:13px;line-height:1.75;color:#0F172A;">
    <li>Strony zobowiązują się do zachowania poufności wszelkich informacji uzyskanych w trakcie realizacji umowy, w szczególności dotyczących procesów biznesowych, danych klientów i architektury systemu.</li>
    <li>Obowiązek poufności obowiązuje przez czas umowy oraz ${blank(b.confidentiality.years, 'X')} ${countForm(b.confidentiality.years, YEARS)} po jej zakończeniu.</li>
  </ol>
</div>`
}

function renderWarranty(b: ContractDedicatedBlocks, editorMode: boolean, activeSection?: string | null): string {
    const attr = sectionAttr('warranty', editorMode, activeSection)
    return `
<div${attr}>
  ${clauseHeading(b.sections, 'warranty', 'ODPOWIEDZIALNOŚĆ I GWARANCJA')}
  <ol style="margin:0;padding-left:20px;font-size:13px;line-height:1.75;color:#0F172A;">
    <li>Wykonawca gwarantuje że system będzie działać zgodnie z zatwierdzoną Specyfikacją Techniczną.</li>
    <li>Wykonawca udziela gwarancji na okres ${blank(b.warranty.months, 'X')} miesięcy od odbioru końcowego.</li>
    <li>Gwarancja obejmuje usunięcie błędów wynikających z prac Wykonawcy w terminie ${blank(b.warranty.fixDays, 'X')} dni roboczych od zgłoszenia.</li>
    <li>Gwarancja nie obejmuje:
      <ol type="a" style="margin:6px 0 0;padding-left:20px;">
        <li>Zmian wprowadzonych przez Zamawiającego lub osoby trzecie po odbiorze</li>
        <li>Awarii infrastruktury serwerowej</li>
        <li>Problemów wynikających z integracji z systemami zewnętrznymi niezależnymi od Wykonawcy</li>
        <li>Nieprawidłowego użytkowania systemu</li>
      </ol>
    </li>
    <li>Łączna odpowiedzialność Wykonawcy ograniczona jest do wysokości wynagrodzenia z ${clauseRef(b.sections, 'payment', 'niniejszej umowy')}.</li>
  </ol>
</div>`
}

function renderTermination(b: ContractDedicatedBlocks, editorMode: boolean, activeSection?: string | null): string {
    const attr = sectionAttr('termination', editorMode, activeSection)
    return `
<div${attr}>
  ${clauseHeading(b.sections, 'termination', 'ROZWIĄZANIE UMOWY')}
  <ol style="margin:0;padding-left:20px;font-size:13px;line-height:1.75;color:#0F172A;">
    <li>Każda ze Stron może rozwiązać umowę za ${blank(b.termination.noticeDays, 'X')}-dniowym pisemnym wypowiedzeniem.</li>
    <li>Rozwiązanie przez Zamawiającego z przyczyn niezależnych od Wykonawcy: Zamawiający zapłaci za prace wykonane do dnia rozwiązania proporcjonalnie do postępu, lecz nie mniej niż suma wpłaconych zaliczek.</li>
    <li>Wykonawca może rozwiązać umowę ze skutkiem natychmiastowym w przypadku opóźnienia w płatności powyżej ${blank(b.termination.immediatePaymentDays, 'X')} dni lub braku współpracy Zamawiającego przez ponad ${blank(b.termination.noCoopDays, 'X')} dni.</li>
    <li>W przypadku rozwiązania umowy Wykonawca przekaże Zamawiającemu kod źródłowy w stanie na dzień rozwiązania, po uregulowaniu wszystkich należności.</li>
  </ol>
</div>`
}

function renderGeneral(b: ContractDedicatedBlocks, editorMode: boolean, activeSection?: string | null): string {
    const attr = sectionAttr('general', editorMode, activeSection)
    return `
<div${attr}>
  ${clauseHeading(b.sections, 'general', 'POSTANOWIENIA KOŃCOWE')}
  <ol style="margin:0;padding-left:20px;font-size:13px;line-height:1.75;color:#0F172A;">
    <li>W sprawach nieuregulowanych stosuje się Kodeks Cywilny.</li>
    <li>Zmiany umowy wymagają formy pisemnej pod rygorem nieważności.</li>
    <li>Spory rozstrzygane będą przez sąd właściwy dla siedziby Wykonawcy.</li>
    <li>Umowę sporządzono w dwóch jednobrzmiących egzemplarzach.</li>
    <li>Integralną częścią umowy jest Specyfikacja Techniczna (Załącznik nr 1) — zatwierdzona przez obie Strony po zakończeniu Etapu 1.</li>
  </ol>
</div>`
}

function renderSection(
    key: DedicatedSectionKey,
    b: ContractDedicatedBlocks,
    editorMode: boolean,
    activeSection?: string | null,
): string {
    switch (key) {
        case 'parties': return renderParties(b, editorMode, activeSection)
        case 'subject': return renderSubject(b, editorMode, activeSection)
        case 'phases': return renderPhases(b, editorMode, activeSection)
        case 'spec': return renderSpec(b, editorMode, activeSection)
        case 'obligations': return renderObligations(b, editorMode, activeSection)
        case 'timeline': return renderTimeline(b, editorMode, activeSection)
        case 'payment': return renderPayment(b, editorMode, activeSection)
        case 'scopeCreep': return renderScopeCreep(b, editorMode, activeSection)
        case 'acceptance': return renderAcceptance(b, editorMode, activeSection)
        case 'infrastructure': return renderInfrastructure(b, editorMode, activeSection)
        case 'gdpr': return renderGdpr(b, editorMode, activeSection)
        case 'copyright': return renderCopyright(b, editorMode, activeSection)
        case 'confidentiality': return renderConfidentiality(b, editorMode, activeSection)
        case 'warranty': return renderWarranty(b, editorMode, activeSection)
        case 'termination': return renderTermination(b, editorMode, activeSection)
        case 'general': return renderGeneral(b, editorMode, activeSection)
        default: return ''
    }
}

// ── Public API ─────────────────────────────────────────────────────────────────

export function buildContractDedicatedHtml(
    blocks: ContractDedicatedBlocks,
    options: NavyContractHtmlOptions = {},
): string {
    const { editorMode = false, zoom = 1.0, activeSection = null } = options
    const b = blocks

    const headerAttr = editorMode
        ? ` data-sq-section="header" style="cursor:pointer;"` : ''
    const signaturesAttr = sectionAttr('signatures', editorMode, activeSection)

    const { contractor, client } = b.parties
    const header = renderNavyHeader(b.header, {
        title: 'UMOWA O WYKONANIE DEDYKOWANEGO SYSTEMU INFORMATYCZNEGO',
        companyName: contractor.name,
        editorMode,
    })
    const signatures = renderNavySignatures([
        { role: 'Wykonawca', name: b.signatures.contractorName || contractor.name, date: b.signatures.contractorDate },
        { role: 'Zamawiający', name: b.signatures.clientName || client.name, date: b.signatures.clientDate },
    ], b.signatures.footerNote)

    const sectionsHtml = b.sections
        .map(key => withPageBreakAfter(
            renderSection(key, b, editorMode, activeSection),
            b.pageBreakAfter.includes(key),
        ))
        .join('\n')

    return buildHtmlDocument({
        title: 'Umowa IT — System dedykowany',
        css: buildNavyContractCss({ editorMode, zoom, contractNumber: b.header.contractNumber }),
        body: `<div class="doc">
  ${withPageBreakAfter(`<div${headerAttr}>${header}</div>`, b.pageBreakAfter.includes('header'))}
  <div class="content" style="padding:24px 48px 40px;">
    ${sectionsHtml}
    <div${signaturesAttr}>${signatures}</div>
  </div>
  ${renderNavyFooter(b.header, [contractor.name, contractor.email])}
</div>
${editorMode ? NAVY_CONTRACT_EDITOR_SCRIPT : ''}`,
    })
}
