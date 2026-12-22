import { buildHtmlBody } from '../services/email/email-transport';

describe('buildHtmlBody', () => {
    it('keeps formatting from the email editor', () => {
        expect(buildHtmlBody('<strong>Cena</strong> <a href="https://smartquote.test">oferta</a>'))
            .toContain('<p><strong>Cena</strong> <a href="https://smartquote.test" rel="noopener noreferrer">oferta</a></p>');
    });

    it('removes scripts, event handlers and unsafe links', () => {
        const html = buildHtmlBody('<b onclick="x()">Cena</b><script>alert(1)</script>\n<a href="javascript:x()">link</a>');

        expect(html).not.toMatch(/onclick|alert|javascript:/);
        expect(html).toContain('Cena');
    });

    it('shows angle brackets typed as text', () => {
        expect(buildHtmlBody('rabat < 10%')).toContain('<p>rabat &lt; 10%</p>');
    });
});
