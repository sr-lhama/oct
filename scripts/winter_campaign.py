"""Shared site chrome and assets for the winter specials page."""

from copy import deepcopy
from pathlib import Path
from shutil import copy2
from urllib.parse import quote

from lxml import etree


PAGE = 'winter-specials.html'
ASSETS = 'winter-specials-assets'
LABELS = {'en': 'Winter Specials', 'pt': 'Ofertas de Inverno', 'es': 'Ofertas de Invierno'}
META = {
    'pt': (
        'Especiais de Inverno para Empresas 2026/2027 | Orlando Custom Tees',
        'Confira os pacotes de inverno da Orlando Custom Tees com camisetas Gildan, mangas longas e moletons. Peça pelo WhatsApp e retire em Orlando.',
    ),
    'es': (
        'Ofertas de Invierno para Empresas 2026/2027 | Orlando Custom Tees',
        'Descubre las ofertas de Orlando Custom Tees en camisetas Gildan, prendas de manga larga y sudaderas. Pide por WhatsApp y recoge en Orlando.',
    ),
}
SPANISH = {
    'Winter Business Specials 2026/2027': 'Ofertas de Invierno para Empresas 2026/2027',
    'Custom apparel.': 'Ropa personalizada.',
    'Ready for your crew.': 'Lista para tu equipo.',
    'Six pieces with your logo printed on the chest and back. Local pickup in Orlando.': 'Seis prendas con tu logo en el pecho y la espalda. Recogida en Orlando.',
    'View the specials': 'Ver las ofertas',
    'Ask on WhatsApp': 'Consultar por WhatsApp',
    'Play with sound': 'Reproducir con sonido',
    'Pick your package': 'Elige tu paquete',
    'Three winter specials. One easy order.': 'Tres ofertas de invierno. Un pedido sencillo.',
    'Tap the offer you want and WhatsApp will open with the package details ready to send.': 'Toca la oferta que quieras. WhatsApp se abrirá con los datos del paquete listos para enviar.',
    'Custom T-shirts': 'Camisetas personalizadas',
    'Classic short-sleeve T-shirts': 'Camisetas clásicas de manga corta',
    'for 6 pieces': 'por 6 prendas',
    'Logo printed on chest and back': 'Logo estampado en el pecho y la espalda',
    'Choose colors and sizes, subject to availability': 'Elige colores y tallas según disponibilidad',
    'Order this package on WhatsApp': 'Pide este paquete por WhatsApp',
    'Long-sleeve T-shirts': 'Camisetas de manga larga',
    'Long-sleeve cotton T-shirts': 'Camisetas de algodón de manga larga',
    'Custom hoodies': 'Sudaderas personalizadas',
    'Fleece hooded sweatshirts': 'Sudaderas de felpa con capucha',
    'Simple ordering': 'Pedidos sencillos',
    'Choose a package. Approve your artwork. Then pay.': 'Elige un paquete. Aprueba el diseño. Después, paga.',
    'Your order starts in WhatsApp, where we confirm your logo, colors and size breakdown. We prepare a digital mockup for your approval before sending the payment link.': 'El pedido comienza por WhatsApp. Allí confirmamos tu logo, los colores y las tallas. Preparamos una muestra digital para que la apruebes antes de enviarte el enlace de pago.',
    'Select a winter special': 'Selecciona una oferta de invierno',
    'Tap the WhatsApp button on the package you want.': 'Toca el botón de WhatsApp del paquete que quieras.',
    'Send your logo and size details': 'Envía tu logo y las tallas',
    'We confirm the colors, sizes and stock with you.': 'Confirmamos contigo los colores, las tallas y la disponibilidad.',
    'Approve the mockup, then pay': 'Aprueba la muestra y luego paga',
    'We send a payment link after you approve the artwork.': 'Te enviamos un enlace de pago cuando apruebes el diseño.',
    'Offer details': 'Detalles de la oferta',
    'Please note:': 'Ten en cuenta:',
    'Available through January 31, 2027, or while supplies last.': 'Disponible hasta el 31 de enero de 2027 o hasta agotar existencias.',
    'Local pickup in Orlando only. Shipping is not available for these specials.': 'Solo para recogida en Orlando. Estas ofertas no incluyen envío.',
    'Applicable sales tax is not included in the displayed price.': 'El precio indicado no incluye el impuesto de venta aplicable.',
    'Colors and sizes must be confirmed before the order is finalized.': 'Confirma los colores y las tallas antes de finalizar el pedido.',
    'Ready to outfit your crew?': '¿Listo para equipar a tu equipo?',
    'Pick a package and start your order directly on WhatsApp.': 'Elige un paquete e inicia tu pedido directamente por WhatsApp.',
    'See the winter specials': 'Ver ofertas de invierno',
}
ORDER = {
    'en': 'Hi! I would like to order the winter special: {product}. I will send my logo here. Please confirm colors, sizes and availability.',
    'pt': 'Olá! Quero pedir a promoção de inverno: {product}. Vou enviar minha logo por aqui. Pode confirmar cores, tamanhos e disponibilidade?',
    'es': '¡Hola! Quiero pedir la oferta de invierno: {product}. Enviaré mi logo por aquí. ¿Pueden confirmar colores, tallas y disponibilidad?',
}


def add_footer_link(page):
    columns = page.xpath('//footer//div[contains(concat(" ",normalize-space(@class)," ")," footer-grid ")]/div[h4]')
    if not columns:
        return
    column = columns[0]
    if any(link.get('href', '').lstrip('/') == PAGE for link in column.findall('a')):
        return
    link = etree.SubElement(column, 'a', href='/' + PAGE)
    link.text = LABELS['en']
    for lang in ('pt', 'es'):
        link.set('data-' + lang, LABELS[lang])


def prepare_page(page, home, revision, lang):
    body = page.find('body')
    home_body = home.find('body')
    for index, selector in enumerate(('./a[@class="skip-link"]', './div[@class="benefitbar"]', './header')):
        element = deepcopy(home_body.xpath(selector)[0])
        for active in element.xpath('.//a[@aria-current]'):
            active.attrib.pop('aria-current', None)
            if active.get('class') == 'active':
                active.attrib.pop('class')
        body.insert(index, element)
    body.append(deepcopy(home_body.find('footer')))
    mobile_nav = deepcopy(home_body.xpath('./nav[@class="oct-app-nav"]')[0])
    for active in mobile_nav.xpath('.//a[@aria-current]'):
        active.attrib.pop('aria-current', None)
    body.append(mobile_nav)
    head = page.find('head')
    head.insert(2, etree.Element('link', rel='stylesheet', href='/css/home-bundle.css?v=' + revision))
    etree.SubElement(head, 'script', defer='defer', src='/js/language.js?v=' + revision)
    if lang == 'es':
        for node in body.xpath('./main//*[@data-en]'):
            node.set('data-es', SPANISH[node.get('data-en')])
    for link in body.xpath('.//a[@data-product]'):
        message = ORDER[lang].format(product=link.get('data-product'))
        link.set('href', 'https://wa.me/14076408703?text=' + quote(message, safe=''))
    if lang in META:
        head.find('title').text, description = META[lang]
        head.find('meta[@name="description"]').set('content', description)


def copy_assets(root, output):
    source = root / 'campaign-pages' / ASSETS
    target = output / ASSETS
    target.mkdir(parents=True, exist_ok=True)
    for file in source.iterdir():
        if file.is_file():
            copy2(file, target / file.name)
    script = (root / 'js/site.js').read_text(encoding='utf-8')
    start = script.index('/* OCT Sr. Lhama — customer sales chat, isolated from checkout and pricing. */')
    end = script.index('/* Google Customer Reviews / Store Widget - OCT */', start)
    (target / 'winter-chat.js').write_text(script[start:end].rstrip() + '\n', encoding='utf-8')
