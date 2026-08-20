"use client";

import Link from "next/link";
import {
  EmptyState,
  PixPostCheckoutStep,
  Section,
  Spinner,
  toast,
} from "@/components";
import { Card } from "@/components/ui/card";
import {
  AddressSection,
  PaymentSection,
  OrderSummary,
  ConfirmButton,
} from "@/components/ecommerce/checkout";
import {
  useCart,
  useCreateAddress,
  useCreateOrder,
  useDeleteAddress,
  useOrderById,
  usePaymentMethods,
  useProfile,
  useShippingMethods,
  useUpdateAddress,
  useUserAddresses,
} from "@/hooks";
import { useAuthStore, useCheckoutStore } from "@/store";
import { normalizePixStatus, isPixMethod, isCashMethod, getQrCodeImageSource } from "@/lib/pix";
import type { CreateAddressPayload, UserAddress } from "@/types/api";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useCallback } from "react";

export default function CheckoutPage() {
  const createOrder = useCreateOrder();
  const router = useRouter();
  const cart = useCart();
  const shippingMethods = useShippingMethods();
  const paymentMethods = usePaymentMethods();
  const userAddresses = useUserAddresses();
  const profile = useProfile();
  const createAddress = useCreateAddress();
  const updateAddress = useUpdateAddress();
  const deleteAddress = useDeleteAddress();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const { state, setAddressField, setField, setPixState, setPostcodeLookup, reset } =
    useCheckoutStore();
  const lastPixStatus = useRef<string>(state.pix.status);
  const [selectedAddressId, setSelectedAddressId] = useState<number | null>(null);
  const [showPixModal, setShowPixModal] = useState(false);

  const userEmail = isAuthenticated ? profile.data?.email : undefined;

  const pixOrder = useOrderById(state.pix.orderId || "", {
    enablePolling: showPixModal && Boolean(state.pix.orderId),
    pollIntervalMs: 5000,
  });

  useEffect(() => {
    if (!pixOrder.data || !showPixModal) return;

    const status = normalizePixStatus(pixOrder.data);
    const qrCode =
      getQrCodeImageSource(pixOrder.data.pix_qr_code_image) ||
      getQrCodeImageSource(pixOrder.data.pix_qr_code) ||
      state.pix.qrCode;
    const copyPasteKey = pixOrder.data.pix_copy_paste || state.pix.copyPasteKey;

    setPixState({ status, qrCode, copyPasteKey });

    if (status === "paid" && lastPixStatus.current !== "paid") {
      toast.success("Pagamento confirmado", { description: "O pagamento PIX foi aprovado." });
      const orderId = state.pix.orderId;
      reset();
      setShowPixModal(false);
      if (orderId) router.push(`/orders/${orderId}`);
      return;
    }

    lastPixStatus.current = status;
  }, [pixOrder.data, setPixState, state.pix.copyPasteKey, state.pix.orderId, state.pix.qrCode, showPixModal, reset, router]);

  const handleSelectSavedAddress = useCallback(
    (addr: UserAddress) => {
      setSelectedAddressId(addr.id);
      const fullName = [addr.first_name, addr.last_name].filter(Boolean).join(" ");
      const numberParts = [addr.line2, addr.line3].filter(Boolean).join(" ");
      setAddressField("full_name", fullName);
      setAddressField("street", addr.line1 || "");
      setAddressField("number", numberParts);
      setAddressField("bairro", addr.line4 || "");
      setAddressField("city", addr.city || "");
      setAddressField("state", addr.state || "");
      setAddressField("cep", addr.postcode || "");
      setAddressField("phone", addr.phone_number || "");
      setPostcodeLookup({
        postcode: (addr.postcode || "").replace(/\D/g, ""),
        city: addr.city || "",
        state: addr.state || "",
      });
    },
    [setAddressField, setPostcodeLookup],
  );

  const handleNewAddress = useCallback(() => {
    setSelectedAddressId(null);
    setAddressField("full_name", "");
    setAddressField("street", "");
    setAddressField("number", "");
    setAddressField("bairro", "");
    setAddressField("city", "");
    setAddressField("state", "");
    setAddressField("cep", "");
    setAddressField("phone", "");
    setPostcodeLookup({ postcode: "", city: "", state: "" });
  }, [setAddressField, setPostcodeLookup]);

  const handleSaveNewAddress = useCallback(
    async (data: CreateAddressPayload) => {
      try {
        await createAddress.mutateAsync(data);
        toast.success("Endereco salvo", { description: "Endereco salvo com sucesso na sua conta." });
        setSelectedAddressId(null);
        handleNewAddress();
      } catch {
        toast.error("Erro ao salvar", { description: "Nao foi possivel salvar o endereco." });
      }
    },
    [createAddress, handleNewAddress],
  );

  const handleUpdateAddress = useCallback(
    async (id: number, data: Partial<CreateAddressPayload>) => {
      try {
        await updateAddress.mutateAsync({ id, data });
        toast.success("Endereco atualizado", { description: "Endereco atualizado com sucesso." });
        setSelectedAddressId(id);
      } catch {
        toast.error("Erro ao atualizar", { description: "Nao foi possivel atualizar o endereco." });
      }
    },
    [updateAddress],
  );

  const handleDeleteAddress = useCallback(
    async (id: number) => {
      try {
        await deleteAddress.mutateAsync(id);
        toast.success("Endereco removido", { description: "Endereco removido com sucesso." });
      } catch {
        toast.error("Erro ao remover", { description: "Nao foi possivel remover o endereco." });
      }
    },
    [deleteAddress],
  );

  function validateBeforeSubmit() {
    const requiredFields: Array<keyof typeof state.shipping_address> = [
      "full_name", "street", "bairro", "cep",
    ];

    if (!state.guest_email.trim()) {
      toast.error("Email obrigatorio", { description: "Informe um email para contato." });
      return false;
    }

    const missing = requiredFields.find((f) => !String(state.shipping_address[f] || "").trim());
    if (missing) {
      toast.error("Endereco incompleto", { description: "Preencha todos os campos obrigatorios do endereco." });
      return false;
    }

    if (!state.shipping_method_code.trim()) {
      toast.error("Frete obrigatorio", { description: "Selecione um metodo de entrega." });
      return false;
    }

    if (!state.payment_method_code.trim()) {
      toast.error("Pagamento obrigatorio", { description: "Selecione um metodo de pagamento." });
      return false;
    }

    return true;
  }

  async function handleSubmit() {
    if (!validateBeforeSubmit()) return;

    try {
      const order = await createOrder.mutateAsync({
        guest_email: state.guest_email,
        shipping_address: state.shipping_address,
        shipping_method_code: state.shipping_method_code,
        payment_method_code: state.payment_method_code,
      });

      if (isPixMethod(state.payment_method_code)) {
        setPixState({
          orderId: order.id,
          status: normalizePixStatus(order),
          qrCode:
            getQrCodeImageSource(order.pix_qr_code_image) ||
            getQrCodeImageSource(order.pix_qr_code),
          copyPasteKey: order.pix_copy_paste || "",
        });
        setShowPixModal(true);
        toast.success("Pedido criado", { description: "Finalize o pagamento usando PIX." });
        return;
      }

      toast.success("Pedido criado", { description: "Seu pedido foi finalizado com sucesso." });
      reset();
      router.push(`/orders/${order.id}`);
    } catch {
      toast.error("Falha no checkout", { description: "Nao foi possivel concluir o pedido." });
    }
  }

  const confirmLabel = isPixMethod(state.payment_method_code)
    ? "Ver PIX"
    : isCashMethod(state.payment_method_code)
      ? "Finalizar pedido"
      : "Confirmar pedido";

  if (cart.isLoading) {
    return (
      <Section className="py-6">
        <div className="flex items-center gap-2 text-sm text-zinc-600">
          <Spinner /> Carregando checkout...
        </div>
      </Section>
    );
  }

  const cartLines = Array.isArray(cart.data?.lines) ? cart.data.lines : [];
  if (!cart.data || cartLines.length === 0) {
    return (
      <Section className="py-6">
        <EmptyState
          title="Seu carrinho esta vazio"
          description="Adicione produtos ao carrinho antes de iniciar o checkout."
          action={
            <Link href="/products" className="text-sm font-medium text-zinc-900 underline">
              Ir para o catalogo
            </Link>
          }
        />
      </Section>
    );
  }

  const selectedShipping = shippingMethods.data?.find(
    (m) => m.code === state.shipping_method_code,
  );

  const pixStatusLabel =
    state.pix.status === "paid" ? "Pago"
      : state.pix.status === "expired" ? "Expirado"
        : "Aguardando";

  return (
    <Section className="py-6">
      <h1 className="mb-4 text-2xl font-semibold text-zinc-900">Checkout</h1>

      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        {/* Left: form sections */}
        <div className="space-y-4">
          <AddressSection
            address={state.shipping_address}
            postcodeLookup={state.postcode_lookup}
            guestEmail={state.guest_email}
            savedAddresses={userAddresses.data}
            isLoadingAddresses={userAddresses.isLoading}
            selectedAddressId={selectedAddressId}
            userEmail={userEmail}
            isAuthenticated={isAuthenticated}
            isSavingAddress={createAddress.isPending || updateAddress.isPending}
            isDeletingAddress={deleteAddress.isPending}
            onAddressChange={setAddressField}
            onPostcodeLookupChange={setPostcodeLookup}
            onGuestEmailChange={(v) => setField("guest_email", v)}
            onSelectSavedAddress={handleSelectSavedAddress}
            onNewAddress={handleNewAddress}
            onSaveNewAddress={handleSaveNewAddress}
            onUpdateAddress={handleUpdateAddress}
            onDeleteAddress={handleDeleteAddress}
          />

          {/* Shipping methods */}
          <Card className="space-y-3">
            <h2 className="text-lg font-semibold text-zinc-900">Frete</h2>
            {shippingMethods.isLoading ? (
              <p className="text-sm text-zinc-600">Carregando opcoes de frete...</p>
            ) : null}
            {shippingMethods.data?.map((method) => (
              <label
                key={method.code}
                className="flex cursor-pointer items-center justify-between rounded-lg border border-zinc-200 p-3"
              >
                <span className="flex items-center gap-2 text-sm text-zinc-700">
                  <input
                    type="radio"
                    name="shipping_method_code"
                    checked={state.shipping_method_code === method.code}
                    onChange={() => setField("shipping_method_code", method.code)}
                  />
                  {method.name}
                </span>
                <span className="text-sm font-medium text-zinc-900">
                  {method.price_incl_tax || "A calcular"}
                </span>
              </label>
            ))}
          </Card>

          <PaymentSection
            methods={paymentMethods.data || []}
            selectedCode={state.payment_method_code}
            isLoading={paymentMethods.isLoading}
            onChange={(v) => setField("payment_method_code", v)}
          />
        </div>

        {/* Right: summary + CTA */}
        <div className="space-y-4">
          <OrderSummary cart={cart.data} shippingMethod={selectedShipping} />
          <div className="hidden lg:block">
            <ConfirmButton
              label={confirmLabel}
              loading={createOrder.isPending}
              onClick={handleSubmit}
            />
          </div>
        </div>
      </div>

      {/* Mobile sticky CTA */}
      <div className="fixed inset-x-0 bottom-0 z-10 border-t border-zinc-200 bg-white p-4 lg:hidden">
        <ConfirmButton
          label={confirmLabel}
          loading={createOrder.isPending}
          onClick={handleSubmit}
        />
      </div>

      {/* Spacer for mobile sticky CTA */}
      <div className="h-20 lg:hidden" />

      {/* PIX post-checkout modal */}
      {showPixModal ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl bg-white p-6">
            <PixPostCheckoutStep
              orderNumber={pixOrder.data?.number || state.pix.orderId}
              status={pixStatusLabel}
              qrCode={state.pix.qrCode}
              copyPasteKey={state.pix.copyPasteKey}
              expiresAt={pixOrder.data?.pix_expires_at}
              onGoToOrder={() => {
                if (!state.pix.orderId) return;
                const orderId = state.pix.orderId;
                reset();
                setShowPixModal(false);
                router.push(`/orders/${orderId}`);
              }}
            />
            {pixOrder.isLoading ? (
              <p className="mt-4 flex items-center gap-2 text-sm text-zinc-600">
                <Spinner /> Atualizando status do pagamento...
              </p>
            ) : null}
            <button
              onClick={() => { reset(); setShowPixModal(false); }}
              className="mt-4 w-full rounded-lg border border-zinc-200 py-2 text-sm text-zinc-600 hover:bg-zinc-50"
            >
              Fechar
            </button>
          </div>
        </div>
      ) : null}
    </Section>
  );
}
