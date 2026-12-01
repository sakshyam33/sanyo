from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Cart
from .serializers import (
    AddToCartSerializer,
    CartSerializer,
    MergeCartSerializer,
    UpdateCartItemSerializer,
)
from .services import (
    add_product_to_cart,
    get_cart_for_request,
    merge_guest_cart,
    remove_cart_item,
    update_cart_item,
)


def cart_payload(cart, request):
    cart = (
        Cart.objects.prefetch_related(
            "items__product__category", "items__product__images"
        )
        .get(pk=cart.pk)
    )
    return CartSerializer(cart, context={"request": request}).data


class CartView(APIView):
    def get(self, request):
        cart = get_cart_for_request(request)
        return Response(cart_payload(cart, request))

    def delete(self, request):
        cart = get_cart_for_request(request)
        cart.items.all().delete()
        return Response(cart_payload(cart, request))


class CartItemCreateView(APIView):
    def post(self, request):
        cart = get_cart_for_request(request)
        serializer = AddToCartSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        add_product_to_cart(
            cart,
            serializer.validated_data["product_id"],
            serializer.validated_data["quantity"],
        )
        return Response(cart_payload(cart, request), status=status.HTTP_201_CREATED)


class CartItemDetailView(APIView):
    def patch(self, request, item_id):
        cart = get_cart_for_request(request)
        serializer = UpdateCartItemSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        update_cart_item(cart, item_id, serializer.validated_data["quantity"])
        return Response(cart_payload(cart, request))

    def delete(self, request, item_id):
        cart = get_cart_for_request(request)
        remove_cart_item(cart, item_id)
        return Response(cart_payload(cart, request))


class CartMergeView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = MergeCartSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        cart = merge_guest_cart(
            request.user, serializer.validated_data["guest_token"]
        )
        return Response(cart_payload(cart, request))
