import json

from django.contrib.auth import get_user_model
from django.test import TestCase, override_settings

from shop.tests.factories import ProductFactory


User = get_user_model()


BRAZIL_ADDRESS = {
    "cep": "77000-120",
    "street": "Avenida JK",
    "number": "123",
    "complement": "Apto 10",
    "bairro": "Centro",
    "city": "Palmas",
    "state": "TO",
    "full_name": "Maria Silva",
    "phone": "+55 63 99999-1234",
}


class PixIntegrationTests(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            username="pix-user",
            email="pix@example.com",
            password="Senha@123",
        )
        self.client.force_login(self.user)
        self.product = ProductFactory(product_class__requires_shipping=False)

    def _add_product(self, quantity: int = 1):
        return self.client.post(
            "/api/basket/add-product/",
            data=json.dumps({"product_id": self.product.id, "quantity": quantity}),
            content_type="application/json",
        )

    def _checkout_pix(self, address: dict | None = None):
        self._add_product()
        payload = {
            "payment_method_code": "pix",
            "shipping_address": address or BRAZIL_ADDRESS,
        }
        return self.client.post(
            "/api/checkout/",
            data=json.dumps(payload),
            content_type="application/json",
        )

    # --- Response shape: no card fields required ---

    def test_pix_checkout_returns_201_with_pix_fields(self):
        response = self._checkout_pix()

        self.assertEqual(response.status_code, 201)
        data = response.json()
        self.assertIn("id", data)
        self.assertIn("pix_qr_code", data)
        self.assertIn("pix_qr_code_image", data)
        self.assertIn("pix_copy_paste", data)
        self.assertIn("pix_expires_at", data)
        self.assertIn("payment_status", data)

    def test_pix_checkout_does_not_require_card_fields(self):
        response = self._checkout_pix()

        self.assertEqual(response.status_code, 201)
        data = response.json()
        self.assertNotIn("card_number", data)
        self.assertNotIn("cvv", data)
        self.assertNotIn("cardholder_name", data)
        self.assertNotIn("card_expiry", data)

    # --- QR code present and valid ---

    def test_pix_qr_code_payload_is_nonempty(self):
        response = self._checkout_pix()

        data = response.json()
        self.assertTrue(data["pix_qr_code"], "pix_qr_code should not be empty")

    def test_pix_qr_code_image_is_valid_url(self):
        response = self._checkout_pix()

        data = response.json()
        qr_image = data.get("pix_qr_code_image")
        self.assertTrue(qr_image, "pix_qr_code_image should not be empty")
        self.assertTrue(
            qr_image.startswith("http"),
            f"pix_qr_code_image should be a URL, got: {qr_image}",
        )

    def test_pix_copy_paste_is_nonempty(self):
        response = self._checkout_pix()

        data = response.json()
        self.assertTrue(data["pix_copy_paste"], "pix_copy_paste should not be empty")

    def test_pix_expires_at_is_present(self):
        response = self._checkout_pix()

        data = response.json()
        self.assertIsNotNone(data["pix_expires_at"], "pix_expires_at should be set")

    # --- Order status ---

    def test_pix_order_status_is_pending_after_checkout(self):
        response = self._checkout_pix()

        data = response.json()
        self.assertEqual(data["status"], "Pending")
        self.assertEqual(data["payment_status"], "pending")

    # --- PixStatusView ---

    def test_pix_status_poll_returns_pending_before_payment(self):
        checkout_resp = self._checkout_pix()
        order_id = checkout_resp.json()["id"]

        status_resp = self.client.get(f"/api/checkout/pix/status/{order_id}/")

        self.assertEqual(status_resp.status_code, 200)
        data = status_resp.json()
        self.assertEqual(data["payment_status"], "pending")

    @override_settings(PIX_GATEWAY_BACKEND="api.checkout.gateway.AlwaysPaidPixGateway")
    def test_pix_status_poll_returns_paid_after_gateway(self):
        checkout_resp = self._checkout_pix()
        order_id = checkout_resp.json()["id"]

        status_resp = self.client.get(f"/api/checkout/pix/status/{order_id}/")

        self.assertEqual(status_resp.status_code, 200)
        data = status_resp.json()
        self.assertEqual(data["payment_status"], "paid")
        self.assertEqual(data["status"], "Authorized")

    # --- Order detail endpoint ---

    def test_order_detail_returns_pix_fields(self):
        checkout_resp = self._checkout_pix()
        order_id = checkout_resp.json()["id"]

        detail_resp = self.client.get(f"/api/orders/{order_id}/")

        self.assertEqual(detail_resp.status_code, 200)
        data = detail_resp.json()
        self.assertIn("pix_qr_code", data)
        self.assertIn("pix_copy_paste", data)
        self.assertIn("pix_expires_at", data)
        self.assertIn("payment_status", data)
        self.assertTrue(data["pix_qr_code"])

    @override_settings(PIX_GATEWAY_BACKEND="api.checkout.gateway.AlwaysPaidPixGateway")
    def test_order_detail_auto_refreshes_pix_status(self):
        checkout_resp = self._checkout_pix()
        order_id = checkout_resp.json()["id"]

        detail_resp = self.client.get(f"/api/orders/{order_id}/")

        self.assertEqual(detail_resp.status_code, 200)
        data = detail_resp.json()
        self.assertEqual(data["payment_status"], "paid")
        self.assertEqual(data["status"], "Authorized")

    def test_order_detail_returns_pending_for_mock_gateway(self):
        checkout_resp = self._checkout_pix()
        order_id = checkout_resp.json()["id"]

        detail_resp = self.client.get(f"/api/orders/{order_id}/")

        self.assertEqual(detail_resp.status_code, 200)
        data = detail_resp.json()
        self.assertEqual(data["payment_status"], "pending")

    # --- Unauthenticated access ---

    def test_unauthenticated_cannot_check_pix_status(self):
        checkout_resp = self._checkout_pix()
        order_id = checkout_resp.json()["id"]

        self.client.logout()
        response = self.client.get(f"/api/checkout/pix/status/{order_id}/")

        self.assertIn(response.status_code, [403, 404])

    def test_unauthenticated_cannot_access_order_detail(self):
        checkout_resp = self._checkout_pix()
        order_id = checkout_resp.json()["id"]

        self.client.logout()
        response = self.client.get(f"/api/orders/{order_id}/")

        self.assertIn(response.status_code, [403, 404])
