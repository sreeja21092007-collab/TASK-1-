from rest_framework import serializers
from .models import Order, OrderItem


class OrderItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = OrderItem
        fields = ["id", "product_id", "product_name", "unit_price", "quantity", "subtotal"]


class OrderSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True, read_only=True)
    item_count = serializers.SerializerMethodField()

    class Meta:
        model = Order
        fields = [
            "id",
            "customer_name",
            "customer_email",
            "customer_phone",
            "delivery_address",
            "city",
            "state",
            "postal_code",
            "subtotal",
            "delivery_charge",
            "total_amount",
            "payment_method",
            "order_status",
            "item_count",
            "created_at",
            "items",
        ]

    def get_item_count(self, obj: Order) -> int:
        return sum(i.quantity for i in obj.items.all())


class CreateOrderSerializer(serializers.Serializer):
    customer_name = serializers.CharField(max_length=150)
    customer_email = serializers.EmailField()
    customer_phone = serializers.CharField(max_length=32)
    delivery_address = serializers.CharField(min_length=5)
    city = serializers.CharField(max_length=120)
    state = serializers.CharField(max_length=120)
    postal_code = serializers.CharField(max_length=32)
