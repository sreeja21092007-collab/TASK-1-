from decimal import Decimal, InvalidOperation
from django.db.models import Q
from django.shortcuts import get_object_or_404
from rest_framework.response import Response
from rest_framework.views import APIView
from .models import Category, Product
from .serializers import CategorySerializer, ProductSerializer


class CategoryListView(APIView):
    def get(self, request):
        categories = Category.objects.all()
        return Response({"categories": CategorySerializer(categories, many=True).data})


class ProductListView(APIView):
    def get(self, request):
        qs = Product.objects.select_related("category").all()

        search = request.query_params.get("search", "").strip()
        if search:
            qs = qs.filter(Q(name__icontains=search) | Q(description__icontains=search) | Q(category__name__icontains=search))

        category = request.query_params.get("category", "").strip()
        if category and category != "all":
            qs = qs.filter(category__slug=category)

        min_price = request.query_params.get("min_price")
        if min_price:
            try:
                qs = qs.filter(price__gte=Decimal(min_price))
            except InvalidOperation:
                pass

        max_price = request.query_params.get("max_price")
        if max_price:
            try:
                qs = qs.filter(price__lte=Decimal(max_price))
            except InvalidOperation:
                pass

        sort = request.query_params.get("sort", "featured")
        order_map = {
            "price_asc": "price",
            "price_desc": "-price",
            "name_asc": "name",
            "name_desc": "-name",
            "rating": "-rating",
        }
        qs = qs.order_by(order_map.get(sort, "-id"))

        serializer = ProductSerializer(qs, many=True)
        return Response({"count": qs.count(), "products": serializer.data})


class ProductDetailView(APIView):
    def get(self, request, pk: int):
        product = get_object_or_404(Product.objects.select_related("category"), pk=pk)
        related = Product.objects.filter(category=product.category).exclude(pk=product.pk)[:3]
        return Response({
            "product": ProductSerializer(product).data,
            "related_products": ProductSerializer(related, many=True).data,
        })
