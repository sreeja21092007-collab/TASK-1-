from django.urls import path
from .views import (
    CartAddView,
    CartDetailView,
    CartRemoveView,
    CartUpdateView,
    OrderDetailView,
    OrderListCreateView,
)

urlpatterns = [
    path("cart/", CartDetailView.as_view(), name="api-cart"),
    path("cart/add/", CartAddView.as_view(), name="api-cart-add"),
    path("cart/update/<int:pk>/", CartUpdateView.as_view(), name="api-cart-update"),
    path("cart/remove/<int:pk>/", CartRemoveView.as_view(), name="api-cart-remove"),
    path("orders/", OrderListCreateView.as_view(), name="api-orders"),
    path("orders/<int:pk>/", OrderDetailView.as_view(), name="api-order-detail"),
]
