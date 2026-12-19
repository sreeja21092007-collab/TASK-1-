from django.contrib import admin
from django.urls import include, path
from django.views.generic import TemplateView

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/", include("accounts.urls")),
    path("api/", include("store.urls")),
    path("api/", include("orders.urls")),
    # Storefront template pages
    path("", TemplateView.as_view(template_name="index.html"), name="home"),
    path("products/", TemplateView.as_view(template_name="products.html"), name="products"),
    path("products/<int:pk>/", TemplateView.as_view(template_name="product_details.html"), name="product_details"),
    path("login/", TemplateView.as_view(template_name="login.html"), name="login"),
    path("register/", TemplateView.as_view(template_name="register.html"), name="register"),
    path("cart/", TemplateView.as_view(template_name="cart.html"), name="cart"),
    path("checkout/", TemplateView.as_view(template_name="checkout.html"), name="checkout"),
    path("order-confirmation/<int:pk>/", TemplateView.as_view(template_name="order_confirmation.html"), name="order_confirmation"),
    path("my-orders/", TemplateView.as_view(template_name="my_orders.html"), name="my_orders"),
    path("profile/", TemplateView.as_view(template_name="profile.html"), name="profile"),
]
