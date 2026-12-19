from django.urls import path
from .views import CategoryListView, ProductDetailView, ProductListView

urlpatterns = [
    path("categories/", CategoryListView.as_view(), name="api-categories"),
    path("products/", ProductListView.as_view(), name="api-products"),
    path("products/<int:pk>/", ProductDetailView.as_view(), name="api-product-detail"),
]
