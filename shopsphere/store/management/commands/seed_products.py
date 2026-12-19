from decimal import Decimal
from django.core.management.base import BaseCommand
from store.models import Category, Product


class Command(BaseCommand):
    help = "Seed ShopSphere database with 4 categories and 16 realistic sample products."

    def handle(self, *args, **options):
        cat_data = [
            ("Electronics", "electronics", "Quiet audio hardware, ambient desk tools, and portable tech."),
            ("Fashion", "fashion", "Tailored wool outerwear, fine merino knitwear, and wardrobe staples."),
            ("Home & Living", "home-living", "Architectural lighting, stoneware vessels, and calm tactile pieces."),
            ("Accessories", "accessories", "Minimalist timepieces, full-grain leather goods, and travel carry."),
        ]
        cats = {}
        for name, slug, desc in cat_data:
            cat, _ = Category.objects.get_or_create(slug=slug, defaults={"name": name, "description": desc})
            cats[slug] = cat

        products = [
            ("Aurelia Quiet ANC Headphones", "Over-ear wireless ANC headphones in matte slate navy.", "189.00", "249.00", "electronics", 18, "4.8"),
            ("Soren Wool-Blend Overcoat", "Single-breasted camel wool-blend overcoat.", "229.00", "295.00", "fashion", 11, "4.9"),
            ("Luma Ceramic Table Lamp", "Sculptural stoneware lamp with antique brass stem.", "118.00", "145.00", "home-living", 14, "4.7"),
            ("Meridian Slate Wristwatch", "39mm steel case wristwatch with cognac leather strap.", "159.00", "199.00", "accessories", 22, "4.9"),
            ("EchoField Sage Portable Speaker", "360-degree portable speaker in sage acoustic fabric.", "129.00", "165.00", "electronics", 25, "4.6"),
            ("Nordic Mechanical Keyboard 75%", "Wireless anodized slate aluminum mechanical keyboard.", "149.00", "179.00", "electronics", 9, "4.8"),
            ("Arc Charging Desk Dock", "Weighted 3-in-1 magnetic wireless charging stand.", "79.00", "99.00", "electronics", 30, "4.5"),
            ("Pulse Studio Earbuds Pro", "True wireless earbuds with hybrid ANC.", "99.00", "129.00", "electronics", 0, "4.4"),
            ("Harbor Merino Crewneck Knit", "Extrafine merino wool pullover in slate navy.", "94.00", "125.00", "fashion", 19, "4.7"),
            ("Linen Relaxed Overshirt", "European flax linen overshirt in muted sage teal.", "76.00", "98.00", "fashion", 16, "4.6"),
            ("Caledon Brushed Wool Scarf", "Brushed lambswool scarf in warm camel sand.", "54.00", "68.00", "fashion", 28, "4.8"),
            ("Terra Matte Stoneware Vase Set", "Wheel-thrown ceramic vessels in chalk and sage.", "64.00", "82.00", "home-living", 21, "4.7"),
            ("Atelier Cotton Waffle Throw", "Organic cotton throw blanket in cool dove grey.", "84.00", "110.00", "home-living", 12, "4.8"),
            ("Kyoto Pour-Over Glass Carafe", "Borosilicate glass coffee server with walnut collar.", "58.00", "74.00", "home-living", 17, "4.9"),
            ("Kestrel Full-Grain Leather Tote", "Vegetable-tanned leather carryall with laptop sleeve.", "168.00", "215.00", "accessories", 8, "4.8"),
            ("Bifold Slim Card Wallet", "Hand-stitched slate-navy calfskin card wallet.", "49.00", "65.00", "accessories", 34, "4.7"),
        ]

        created_count = 0
        for name, desc, price, orig, cat_slug, stock, rating in products:
            _, created = Product.objects.get_or_create(
                name=name,
                defaults={
                    "description": desc,
                    "price": Decimal(price),
                    "original_price": Decimal(orig),
                    "category": cats[cat_slug],
                    "stock": stock,
                    "rating": Decimal(rating),
                },
            )
            if created:
                created_count += 1

        self.stdout.write(self.style.SUCCESS(f"Seeded {created_count} new products across {len(cats)} categories."))
