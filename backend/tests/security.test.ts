import './helpers/setupEnv.js';

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { sanitizarConteudoHtml } from '../src/utils/sanitizeHtml.js';
import { detectarTipoImagemReal } from '../src/routes/upload.routes.js';
import { anexarSufixoSlug, gerarSlug } from '../src/utils/slugify.js';
import { resolverUrlIcsGoogleAgenda } from '../src/utils/googleCalendarUrl.js';
import { ehUrlGoogleMapsEmbed, ehUrlHttpSegura } from '../src/utils/urlSeguro.js';

describe('Utilitários de segurança e validação', () => {
  it('sanitizarConteudoHtml remove scripts, handlers inline e links javascript:, mantendo HTML seguro', () => {
    const malicioso =
      '<p>Texto <strong>válido</strong></p>' +
      '<script>alert(1)</script>' +
      '<img src="https://img.exemplo/foto.webp" onerror="alert(2)" />' +
      '<a href="javascript:alert(3)">Clique</a>' +
      '<a href="https://santuario.org" target="_blank">Site</a>';

    const limpo = sanitizarConteudoHtml(malicioso);
    assert.ok(limpo.includes('<p>Texto <strong>válido</strong></p>'));
    assert.ok(!limpo.includes('<script'));
    assert.ok(!limpo.includes('onerror'));
    assert.ok(!limpo.includes('javascript:'));
    assert.ok(limpo.includes('rel="noopener noreferrer"'));
  });

  it('detectarTipoImagemReal valida magic bytes e bloqueia SVG/HTML disfarçado', () => {
    const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]);
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
    const webp = Buffer.from('RIFF\x00\x00\x00\x00WEBP', 'latin1');
    const gif = Buffer.from('GIF89a\x01\x00\x01\x00\x00\x00', 'latin1');
    const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script/></svg>');
    const html = Buffer.from('<html><body>xss</body></html>');

    assert.equal(detectarTipoImagemReal(jpeg), 'jpeg');
    assert.equal(detectarTipoImagemReal(png), 'png');
    assert.equal(detectarTipoImagemReal(webp), 'webp');
    assert.equal(detectarTipoImagemReal(gif), 'gif');
    assert.equal(detectarTipoImagemReal(svg), null);
    assert.equal(detectarTipoImagemReal(html), null);
  });

  it('gerarSlug e anexarSufixoSlug evitam slug vazio, hífens nas pontas e estouro de VARCHAR', () => {
    assert.equal(gerarSlug('--- Festa de São Fidélis! ---'), 'festa-de-sao-fidelis');
    assert.equal(gerarSlug('🎉🎉🎉'), 'item');
    const longo = 'a'.repeat(300);
    assert.ok(gerarSlug(longo, 160).length <= 160);
    assert.ok(anexarSufixoSlug(gerarSlug(longo, 250), 180).length <= 180);
  });

  it('resolverUrlIcsGoogleAgenda valida IDs com @, evita URIError e preserva full.ics', () => {
    assert.throws(() => resolverUrlIcsGoogleAgenda('@@@ invalido'));
    assert.throws(() => resolverUrlIcsGoogleAgenda('https://calendar.google.com/calendar/ical/%ZZ/public/basic.ics'));

    const full = resolverUrlIcsGoogleAgenda(
      'https://calendar.google.com/calendar/ical/paroquia%40gmail.com/public/full.ics'
    );
    assert.equal(full.calendarId, 'paroquia@gmail.com');
    assert.ok(full.icsUrl.endsWith('/public/full.ics'));
  });

  it('valida URLs HTTP seguras e embeds restritos do Google Maps', () => {
    assert.equal(ehUrlHttpSegura('https://santuario.org/foto.webp'), true);
    assert.equal(ehUrlHttpSegura('javascript:alert(1)'), false);
    assert.equal(ehUrlHttpSegura('data:text/html,xss'), false);

    assert.equal(ehUrlGoogleMapsEmbed('https://www.google.com/maps/embed?pb=!1m18'), true);
    assert.equal(ehUrlGoogleMapsEmbed('https://maps.google.com/?q=teste'), false);
    assert.equal(ehUrlGoogleMapsEmbed('https://evil.com/maps/embed'), false);
  });
});
