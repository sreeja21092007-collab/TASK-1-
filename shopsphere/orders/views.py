from decimal import Decimal
from django.conf import settings
from django.db import transaction
from django.db.models import F
from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from store.models import Product
from .models import Cart, CartItem, Order, OrderItem
from .serializers import CreateOrderSerializer, OrderSerializer


def serialize_cart(cart: Cart):
    items = list(cart.items.select_related("product", "product__category").all())
    subtotal = sum((item.product.price * item.quantity for item in items), Decimal("0.00"))
    threshold = Decimal(str(settings.FREE_DELIVERY_THRESHOLD))
    fee = Decimal("0.00") if subtotal == 0 or subtotal >= threshold else Decimal(str(settings.STANDARD_DELIVERY_FEE))
    return {
        "items": [
            {
                "id": item.id,
                "product_id": item.product_id,
                "name": item.product.name,
                "category": item.product.category.name,
                "unit_price": str(item.product.price),
                "quantity": item.quantity,
                "stock": item.product.stock,
                "subtotal": str(item.product.price * item.quantity),
            }
            for item in items
        ],
        "item_count": sum(item.quantity for item in items),
        "subtotal": str(subtotal),
        "delivery_charge": str(fee),
        "grand_total": str(subtotal + fee),
    }


class CartDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        cart, _ = Cart.objects.get_or_create(user=request.user)
        return Response(serialize_cart(cart))


class CartAddView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        product_id = request.data.get("product_id")
        try:
            quantity = int(request.data.get("quantity", 1))
        except (TypeError, ValueError):
            return Response({"error": "Quantity must be a positive integer."}, status=status.HTTP_400_BAD_REQUEST)

        if quantity <= 0:
            return Response({"error": "Quantity must be at least 1."}, status=status.HTTP_400_BAD_REQUEST)

        product = get_object_or_404(Product, pk=product_id)
        if product.stock <= 0:
            return Response({"error": f"{product.name} is out of stock."}, status=status.HTTP_409_CONFLICT)

        cart, _ = Cart.objects.get_or_create(user=request.user)
        item, created = CartItem.objects.get_or_create(cart=cart, product=product, defaults={"quantity": quantity})
        if not created:
            next_qty = item.quantity + quantity
            if next_qty > product.stock:
                return Response({"error": f"Only {product.stock} available in stock."}, status=status.HTTP_409_CONFLICT)
            item.quantity = next_qty
            item.save(update_fields=["quantity"])
        elif quantity > product.stock:
            item.delete()
            return Response({"error": f"Only {product.stock} available in stock."}, status=status.HTTP_409_CONFLICT)

        return Response(serialize_cart(cart), status=status.HTTP_201_CREATED)


class CartUpdateView(APIView):
    permission_classes = [IsAuthenticated]

    def patch(self, request, pk: int):
        try:
            quantity = int(request.data.get("quantity"))
        except (TypeError, ValueError):
            return Response({"error": "Quantity must be a positive integer."}, status=status.HTTP_400_BAD_REQUEST)
        if quantity <= 0:
            return Response({"error": "Quantity must be at least 1."}, status=status.HTTP_400_BAD_REQUEST)

        cart, _ = Cart.objects.get_or_create(user=request.user)
        item = get_object_or_404(CartItem.objects.select_related("product"), pk=pk, cart=cart)
        if quantity > item.product.stock:
            return Response({"error": f"Only {item.product.stock} available in stock."}, status=status.HTTP_409_CONFLICT)

        item.quantity = quantity
        item.save(update_fields=["quantity"])
        return Response(serialize_cart(cart))


class CartRemoveView(APIView):
    permission_classes = [IsAuthenticated]

    def delete(self, request, pk: int):
        cart, _ = Cart.objects.get_or_create(user=request.user)
        item = get_object_or_404(CartItem, pk=pk, cart=cart)
        item.delete()
        return Response(serialize_cart(cart))


class OrderListCreateView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        orders = Order.objects.filter(user=request.user).prefetch_related("items")
        return Response({"orders": OrderSerializer(orders, many=True).data})

    @transaction.atomic
    def post(self, request):
        serializer = CreateOrderSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        cart = Cart.objects.filter(user=request.user).first()
        if not cart:
            return Response({"error": "Your shopping cart is empty."}, status=status.HTTP_400_BAD_REQUEST)

        items = list(cart.items.select_related("product").select_for_update())
        if not items:
            return Response({"error": "Your shopping cart is empty."}, status=status.HTTP_400_BAD_REQUEST)

        subtotal = Decimal("0.00")
        for item in items:
            updated = Product.objects.filter(pk=item.product_id, stock__gte=item.quantity).update(
                stock=F("stock") - item.quantity
            )
            if updated == 0:
                transaction.set_rollback(True)
                return Response(
                    {"error": f"Insufficient stock for {item.product.name}."},
                    status=status.HTTP_409_CONFLICT,
                )
            subtotal += item.product.price * item.quantity

        threshold = Decimal(str(settings.FREE_DELIVERY_THRESHOLD))
        delivery_charge = Decimal("0.00") if subtotal >= threshold else Decimal(str(settings.STANDARD_DELIVERY_FEE))
        total = subtotal + delivery_charge

        data = serializer.validated_data
        order = Order.objects.create(
            user=request.user,
            customer_name=data["customer_name"],
            customer_email=data["customer_email"],
            customer_phone=data["customer_phone"],
            delivery_address=data["delivery_address"],
            city=data["city"],
            state=data["state"],
            postal_code=data["postal_code"],
            subtotal=subtotal,
            delivery_charge=delivery_charge,
            total_amount=total,
            payment_method="Cash on Delivery",
            order_status="Confirmed",
        )

        OrderItem.objects.bulk_create([
            OrderItem(
                order=order,
                product=item.product,
                product_name=item.product.name,
                unit_price=item.product.price,
                quantity=item.quantity,
                subtotal=item.product.price * item.quantity,
            )
            for item in items
        ])

        cart.items.all().delete()
        return Response({"order": OrderSerializer(order).data}, status=status.HTTP_201_CREATED)


class OrderDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, pk: int):
        order = get_object_or_404(Order.objects.prefetch_related("items"), pk=pk, user=request.user)
        return Response({"order": OrderSerializer(order).data})
