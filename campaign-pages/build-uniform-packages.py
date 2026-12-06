"""Build the ready-to-order uniform catalog and its five direct links."""

from dataclasses import dataclass
from html import escape
from pathlib import Path
import sys
from urllib.parse import quote


ORIGIN = "https://orlandocustomtees.com"
SALES_EMAIL = "fabio@orlandocustomtees.com"


@dataclass(frozen=True)
class Package:
    slug: str
    name: str
    items: str
    total: int
    images: tuple[tuple[str, str], ...]


TEE = ("gildan-64000.webp", "Gildan 64000 Softstyle T-shirt")
POLO = ("team365-tt21.webp", "Team 365 TT21 polo")
PERFORMANCE = ("team365-tt11.webp", "Team 365 TT11 performance T-shirt")
HOODIE = ("premium-hoodie.webp", "Pullover hoodie")

PACKAGES = (
    Package("essential-crew", "Essential Crew", "12 Gildan 64000 Softstyle T-shirts", 240, (TEE,)),
    Package("professional-polo", "Professional Polo", "12 Team 365 TT21 polos", 264, (POLO,)),
    Package("performance-crew", "Performance Crew", "12 Team 365 TT11 performance T-shirts", 264, (PERFORMANCE,)),
    Package("winter-crew", "Winter Crew", "12 Gildan 18500 hoodies", 384, (HOODIE,)),
    Package("business-combo", "Business Combo", "6 Gildan 64000 Softstyle T-shirts + 6 Team 365 TT21 polos", 252, (TEE, POLO)),
)


def document(title, description, url_path, main):
    return f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="description" content="{escape(description, quote=True)}">
<link rel="canonical" href="{ORIGIN}{url_path}">
<link rel="icon" href="/favicon.ico">
<link rel="stylesheet" href="/packages/uniform-packages.css">
<title>{escape(title)} | Orlando Custom Tees</title>
</head>
<body>
<header class="package-header">
  <a href="/" aria-label="Orlando Custom Tees home"><img src="/assets/images/logo-official.webp" alt="Orlando Custom Tees"></a>
  <nav aria-label="Packages"><a href="/uniform-packages.html">Uniform packages</a><a href="/winter-specials.html">Winter specials</a></nav>
</header>
<main>{main}</main>
<footer class="package-footer">Orlando Custom Tees · Orlando, Florida</footer>
</body>
</html>
"""


def images(package):
    return "".join(
        f'<img src="/assets/products/{filename}" alt="{escape(alt, quote=True)}" width="560" height="400" loading="lazy" decoding="async">'
        for filename, alt in package.images
    )


def card(package):
    return f"""
<article class="package-card">
  <div class="package-picture">{images(package)}</div>
  <div class="package-info">
    <h3>{package.name}</h3><p>{package.items}</p>
    <p class="package-price">${package.total}</p>
    <a class="package-button" href="/packages/{package.slug}.html">Choose {package.name}</a>
  </div>
</article>
"""


def catalog():
    body = f"""
<section class="package-hero">
  <div>
    <p class="package-kicker">Custom uniforms for Orlando businesses</p>
    <h1>Uniform packages for your crew</h1>
    <p>Choose a 12-piece package with your logo printed in full-color DTF on the chest and back.</p>
  </div>
</section>
<section class="package-list" aria-labelledby="packages-title">
  <h2 id="packages-title">Choose your package</h2>
  <p>Package prices are in USD. Applicable taxes and shipping are separate.</p>
  <div class="package-grid">{''.join(card(package) for package in PACKAGES)}</div>
</section>
"""
    return document("Ready-to-order uniform packages", "12-piece custom uniform packages with full-color DTF in Orlando.", "/uniform-packages.html", body)


def order_link(package):
    subject = f"Uniform order - {package.name}"
    body = (
        f"Hi Orlando Custom Tees,\n\nI'd like to order the {package.name} package.\n"
        f"Package: {package.items}\nPackage price: ${package.total} before applicable tax and shipping.\n\n"
        "Name:\nBusiness name:\nEmail:\nPhone:\nPreferred color(s):\nSizes and quantities:\n"
        "Pickup or shipping:\nDate needed:\n\nI'll attach my logo to this email."
    )
    return f"mailto:{SALES_EMAIL}?subject={quote(subject, safe='')}&amp;body={quote(body, safe='')}"


def detail(package):
    base = f"""
<div class="package-detail">
  <div class="package-picture">{images(package)}</div>
  <div class="package-info">
    <p class="package-kicker">12-piece uniform package</p>
    <h1>{package.name}</h1>
    <p class="package-items">{package.items}</p>
    <p>Full-color DTF logo on the chest and back.</p>
    <p class="package-price">${package.total}</p>
    <p>Applicable tax and shipping are separate. Colors and sizes are subject to availability.</p>
    <a class="package-button" href="{order_link(package)}">Start your order by email</a>
    <p class="package-order-note">Attach your logo and include your sizes. We confirm availability, send a mockup for approval and then send your payment link.</p>
    <a class="package-back" href="/uniform-packages.html">See all uniform packages</a>
  </div>
</div>
"""
    return document(package.name, f"{package.items} with chest and back DTF printing.", f"/packages/{package.slug}.html", base)


def build(destination):
    destination = Path(destination)
    details = destination / "packages"
    details.mkdir(parents=True, exist_ok=True)
    (destination / "uniform-packages.html").write_text(catalog(), encoding="utf-8")
    for package in PACKAGES:
        (details / (package.slug + ".html")).write_text(detail(package), encoding="utf-8")


if __name__ == "__main__":
    build(sys.argv[1])
