from decimal import Decimal
from django.contrib.auth.models import User
from django.urls import reverse
from rest_framework.test import APITestCase
from .models import Category, Product


class ShopSphereAPITests(APITestCase):
    def setUp(self):
        self.cat_elec = Category.objects.create(name="Electronics", slug="electronics")
        self.headphones = Product.objects.create(
            name="Aurelia Headphones",
            description="Wireless ANC",
            price=Decimal("189.00"),
            original_price=Decimal("249.00"),
            category=self.cat_elec,
            stock=5,
            rating=Decimal("4.80"),
        )
        self.out_of_stock = Product.objects.create(
            name="Pulse Earbuds",
            description="True wireless",
            price=Decimal("99.00"),
            original_price=Decimal("129.00"),
            category=self.cat_elec,
            stock=0,
            rating=Decimal("4.40"),
        )

    def test_product_listing_and_search(self):
        res = self.client.get("/api/products/?search=Aurelia")
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.data["count"], 1)

    def test_registration_duplicate_blocked_and_order_isolation(self):
        payload = {
            "full_name": "Alex Taylor",
            "email": "alex@example.com",
            "phone": "5551234567",
            "password": "Password1",
            "confirm_password": "Password1",
        }
        r1 = self.client.post("/api/register/", payload, format="json")
        self.assertEqual(r1.status_code, 201)

        r_dup = self.client.post("/api/register/", payload, format="json")
        self.assertEqual(r_dup.status_code, 400)

        # Out-of-stock rejected
        r_oos = self.client.post("/api/cart/add/", {"product_id": self.out_of_stock.id, "quantity": 1}, format="json")
        self.assertEqual(r_oos.status_code, 409)

        # Valid add & checkout
        r_add = self.client.post("/api/cart/add/", {"product_id": self.headphones.id, "quantity": 2}, format="json")
        self.assertEqual(r_add.status_code, 201)
        self.assertEqual(r_add.data["subtotal"], "378.00")

        r_order = self.client.post(
            "/api/orders/",
            {
                "customer_name": "Alex Taylor",
                "customer_email": "alex@example.com",
                "customer_phone": "5551234567",
                "delivery_address": "123 Market St",
                "city": "Austin",
                "state": "TX",
                "postal_code": "78701",
            },
            format="json",
        )
        self.assertEqual(r_order.status_code, 201)
        self.headphones.refresh_from_db()
        self.assertEqual(self.headphones.stock, 3)

        # Another user cannot read Alex's order
        order_id = r_order.data["order"]["id"]
        self.client.post("/api/logout/")
        self.client.post(
            "/api/register/",
            {
                "full_name": "Jordan Lee",
                "email": "jordan@example.com",
                "phone": "5557654321",
                "password": "Password2",
                "confirm_password": "Password2",
            },
            format="json",
        )
        r_other = self.client.get(f"/api/orders/{order_id}/")
        self.assertEqual(r_other.status_code, 404)
