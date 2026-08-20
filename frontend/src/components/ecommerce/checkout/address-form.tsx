"use client";

import { Spinner } from "@/components/feedback/spinner";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/ui/toast";
import { cn } from "@/lib/cn";
import { addressService } from "@/services";
import type { PostcodeLookupState, ShippingAddressPayload } from "@/types/api";
import { useEffect, useRef, useState, useCallback } from "react";

type AddressFormProps = {
  address: ShippingAddressPayload;
  postcodeLookup: PostcodeLookupState;
  guestEmail: string;
  userEmail?: string;
  isAuthenticated?: boolean;
  onAddressChange: <K extends keyof ShippingAddressPayload>(
    field: K,
    value: ShippingAddressPayload[K],
  ) => void;
  onPostcodeLookupChange: (value: PostcodeLookupState) => void;
  onGuestEmailChange: (value: string) => void;
};

function formatCep(value: string) {
  const digits = value.replace(/\D/g, "").slice(0, 8);
  if (digits.length <= 5) return digits;
  return `${digits.slice(0, 5)}-${digits.slice(5)}`;
}

function formatBrazilianPhone(value: string) {
  const digits = value.replace(/\D/g, "").slice(0, 11);
  if (digits.length <= 2) return digits.length ? `(${digits}` : "";
  if (digits.length <= 7) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7, 11)}`;
}

export function AddressForm({
  address,
  postcodeLookup,
  guestEmail,
  userEmail,
  isAuthenticated,
  onAddressChange,
  onPostcodeLookupChange,
  onGuestEmailChange,
}: AddressFormProps) {
  const [isLookingUpCep, setIsLookingUpCep] = useState(false);
  const lookupControllerRef = useRef<AbortController | null>(null);
  const activeLookupPostcodeRef = useRef("");
  const [autoFilledFields, setAutoFilledFields] = useState({
    street: false,
    bairro: false,
    city: false,
    state: false,
  });
  const hasShownMissingDetailsToast = useRef(false);
  const hasAutoFilledEmail = useRef(false);

  const normalizedCep = address.cep.replace(/\D/g, "");
  const visiblePostcodeDetails =
    normalizedCep.length === 8 && postcodeLookup.postcode === normalizedCep
      ? postcodeLookup
      : null;
  const isAddressUnlocked = normalizedCep.length === 8;

  const emailSource = isAuthenticated && userEmail ? userEmail : null;

  useEffect(() => {
    if (emailSource && !guestEmail && !hasAutoFilledEmail.current) {
      hasAutoFilledEmail.current = true;
      onGuestEmailChange(emailSource);
    }
  }, [emailSource, guestEmail, onGuestEmailChange]);

  const runPostcodeLookup = useCallback(
    async (postcode: string) => {
      if (postcode.length !== 8) return;
      if (postcodeLookup.postcode === postcode || activeLookupPostcodeRef.current === postcode) return;

      lookupControllerRef.current?.abort();
      const controller = new AbortController();
      lookupControllerRef.current = controller;
      activeLookupPostcodeRef.current = postcode;
      setIsLookingUpCep(true);

      try {
        const data = await addressService.lookupPostcode(postcode, controller.signal);

        if (data.erro) {
          onPostcodeLookupChange({ postcode: "", city: "", state: "" });
          setAutoFilledFields({ street: false, bairro: false, city: false, state: false });
          toast.error("CEP invalido", { description: "Nao foi possivel localizar o endereco para esse CEP." });
          return;
        }

        const street = data.logradouro || "";
        const neighborhood = data.bairro || "";
        const city = data.localidade || "";
        const state = data.uf || "";

        onPostcodeLookupChange({ postcode, city, state });
        onAddressChange("cep", data.cep || address.cep);
        onAddressChange("street", street);
        onAddressChange("bairro", neighborhood);
        onAddressChange("city", city);
        onAddressChange("state", state);
        setAutoFilledFields({
          street: Boolean(street),
          bairro: Boolean(neighborhood),
          city: Boolean(city),
          state: Boolean(state),
        });

        if (!street && !neighborhood && !hasShownMissingDetailsToast.current) {
          hasShownMissingDetailsToast.current = true;
          toast.success(
            "CEP localizado",
            { description: "Cidade e UF foram identificadas. Complete logradouro e bairro manualmente." },
          );
        }
      } catch (error) {
        if (controller.signal.aborted) return;
        onPostcodeLookupChange({ postcode: "", city: "", state: "" });
        setAutoFilledFields({ street: false, bairro: false, city: false, state: false });
        console.error(error);
        toast.error("Falha ao buscar CEP", { description: "Nao foi possivel preencher o endereco automaticamente." });
      } finally {
        if (!controller.signal.aborted) setIsLookingUpCep(false);
        if (lookupControllerRef.current === controller) lookupControllerRef.current = null;
        if (activeLookupPostcodeRef.current === postcode) activeLookupPostcodeRef.current = "";
      }
    },
    [address.cep, onAddressChange, onPostcodeLookupChange, postcodeLookup.postcode],
  );

  const handleCepChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      hasShownMissingDetailsToast.current = false;
      setIsLookingUpCep(false);
      setAutoFilledFields({ street: false, bairro: false, city: false, state: false });
      onPostcodeLookupChange({ postcode: "", city: "", state: "" });
      onAddressChange("cep", formatCep(event.target.value));
    },
    [onAddressChange, onPostcodeLookupChange],
  );

  const handleCepKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLInputElement>) => {
      if (event.key !== "Tab") return;
      const tabPostcode = event.currentTarget.value.replace(/\D/g, "").slice(0, 8);
      if (tabPostcode.length === 8) void runPostcodeLookup(tabPostcode);
    },
    [runPostcodeLookup],
  );

  useEffect(() => {
    if (normalizedCep.length !== 8) return;
    const timeoutId = window.setTimeout(() => void runPostcodeLookup(normalizedCep), 350);
    return () => window.clearTimeout(timeoutId);
  }, [normalizedCep, runPostcodeLookup]);

  useEffect(() => {
    return () => { lookupControllerRef.current?.abort(); };
  }, []);

  return (
    <div className="grid gap-3">
      <Input
        required
        autoComplete="name"
        placeholder="Nome completo"
        value={address.full_name}
        onChange={(e) => onAddressChange("full_name", e.target.value)}
      />

      {emailSource ? (
        <div className="flex items-center gap-2 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2.5 text-sm text-zinc-600">
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect width="20" height="16" x="2" y="4" rx="2"/>
            <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>
          </svg>
          <span>Email: <strong>{emailSource}</strong></span>
        </div>
      ) : (
        <Input
          required
          type="email"
          autoComplete="email"
          placeholder="Email para contato"
          value={guestEmail}
          onChange={(e) => onGuestEmailChange(e.target.value)}
        />
      )}

      <Input
        placeholder="Telefone"
        autoComplete="tel-national"
        inputMode="numeric"
        maxLength={15}
        value={formatBrazilianPhone(address.phone || "")}
        onChange={(e) => onAddressChange("phone", formatBrazilianPhone(e.target.value))}
      />

      <Input
        required
        placeholder="CEP"
        inputMode="numeric"
        autoComplete="postal-code"
        maxLength={9}
        value={address.cep}
        onChange={handleCepChange}
        onKeyDown={handleCepKeyDown}
      />

      <Input
        required
        placeholder="Logradouro"
        value={address.street}
        onChange={(e) => {
          setAutoFilledFields((c) => ({ ...c, street: false }));
          onAddressChange("street", e.target.value);
        }}
        disabled={!isAddressUnlocked}
        className={cn(autoFilledFields.street && "border-emerald-300 bg-emerald-50 focus:ring-emerald-200")}
      />

      <Input
        placeholder="Numero"
        value={address.number || ""}
        onChange={(e) => onAddressChange("number", e.target.value)}
        disabled={!isAddressUnlocked}
      />

      <Input
        required
        placeholder="Bairro"
        value={address.bairro}
        onChange={(e) => {
          setAutoFilledFields((c) => ({ ...c, bairro: false }));
          onAddressChange("bairro", e.target.value);
        }}
        disabled={!isAddressUnlocked}
        className={cn(autoFilledFields.bairro && "border-emerald-300 bg-emerald-50 focus:ring-emerald-200")}
      />

      {isLookingUpCep ? (
        <p className="-mt-1 flex items-center gap-1 text-xs text-zinc-500">
          <Spinner /> Buscando endereco pelo CEP...
        </p>
      ) : null}

      <Input
        readOnly
        placeholder="Cidade"
        value={visiblePostcodeDetails?.city || ""}
        disabled={!isAddressUnlocked}
        className={cn(autoFilledFields.city && "border-emerald-300 bg-emerald-50 focus:ring-emerald-200")}
      />

      <Input
        readOnly
        placeholder="UF"
        value={visiblePostcodeDetails?.state || ""}
        disabled={!isAddressUnlocked}
        className={cn(autoFilledFields.state && "border-emerald-300 bg-emerald-50 focus:ring-emerald-200")}
      />
    </div>
  );
}
