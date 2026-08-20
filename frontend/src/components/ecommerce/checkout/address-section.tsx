"use client";

import { Spinner } from "@/components/feedback/spinner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/cn";
import type {
  CreateAddressPayload,
  PostcodeLookupState,
  ShippingAddressPayload,
  UserAddress,
} from "@/types/api";
import { useState, useCallback } from "react";
import { AddressForm } from "./address-form";

type AddressSectionProps = {
  address: ShippingAddressPayload;
  postcodeLookup: PostcodeLookupState;
  guestEmail: string;
  savedAddresses?: UserAddress[];
  isLoadingAddresses?: boolean;
  selectedAddressId: number | null;
  userEmail?: string;
  isAuthenticated?: boolean;
  isSavingAddress?: boolean;
  isDeletingAddress?: boolean;
  onAddressChange: <K extends keyof ShippingAddressPayload>(
    field: K,
    value: ShippingAddressPayload[K],
  ) => void;
  onPostcodeLookupChange: (value: PostcodeLookupState) => void;
  onGuestEmailChange: (value: string) => void;
  onSelectSavedAddress: (address: UserAddress) => void;
  onNewAddress: () => void;
  onSaveNewAddress: (data: CreateAddressPayload) => void;
  onUpdateAddress: (id: number, data: Partial<CreateAddressPayload>) => void;
  onDeleteAddress: (id: number) => void;
};

function addressToCreatePayload(addr: ShippingAddressPayload): CreateAddressPayload {
  const nameParts = addr.full_name.split(" ");
  const firstName = nameParts[0] || addr.full_name;
  const lastName = nameParts.slice(1).join(" ") || "";
  const numberParts = (addr.number || "").split(" ");
  const line2 = numberParts[0] || "";
  const line3 = numberParts.slice(1).join(" ") || "";

  return {
    first_name: firstName,
    last_name: lastName,
    line1: addr.street,
    line2,
    line3,
    line4: addr.bairro,
    city: addr.city,
    state: addr.state,
    postcode: addr.cep.replace(/\D/g, ""),
    phone_number: addr.phone ? addr.phone.replace(/\D/g, "") : undefined,
  };
}

export function AddressSection({
  address,
  postcodeLookup,
  guestEmail,
  savedAddresses,
  isLoadingAddresses,
  selectedAddressId,
  userEmail,
  isAuthenticated,
  isSavingAddress,
  isDeletingAddress,
  onAddressChange,
  onPostcodeLookupChange,
  onGuestEmailChange,
  onSelectSavedAddress,
  onNewAddress,
  onSaveNewAddress,
  onUpdateAddress,
  onDeleteAddress,
}: AddressSectionProps) {
  const [editingAddressId, setEditingAddressId] = useState<number | null>(null);
  const [showForm, setShowForm] = useState(selectedAddressId === null);
  const [showDeleteConfirmId, setShowDeleteConfirmId] = useState<number | null>(null);

  const hasSavedAddresses = savedAddresses && savedAddresses.length > 0;

  const normalizedCep = address.cep.replace(/\D/g, "");
  const isAddressComplete =
    Boolean(address.full_name) &&
    Boolean(address.street) &&
    Boolean(address.bairro) &&
    normalizedCep.length === 8;

  const handleSelectAddress = useCallback(
    (addr: UserAddress) => {
      setEditingAddressId(null);
      setShowForm(false);
      onSelectSavedAddress(addr);
    },
    [onSelectSavedAddress],
  );

  const handleNewAddress = useCallback(() => {
    setEditingAddressId(null);
    setShowForm(true);
    onNewAddress();
  }, [onNewAddress]);

  const handleEditAddress = useCallback(
    (addr: UserAddress) => {
      setEditingAddressId(addr.id);
      setShowForm(true);
      const fullName = [addr.first_name, addr.last_name].filter(Boolean).join(" ");
      const numberParts = [addr.line2, addr.line3].filter(Boolean).join(" ");
      onAddressChange("full_name", fullName);
      onAddressChange("street", addr.line1 || "");
      onAddressChange("number", numberParts);
      onAddressChange("bairro", addr.line4 || "");
      onAddressChange("city", addr.city || "");
      onAddressChange("state", addr.state || "");
      onAddressChange("cep", addr.postcode || "");
      onAddressChange("phone", addr.phone_number || "");
      onPostcodeLookupChange({
        postcode: (addr.postcode || "").replace(/\D/g, ""),
        city: addr.city || "",
        state: addr.state || "",
      });
    },
    [onAddressChange, onPostcodeLookupChange],
  );

  const handleSaveEdit = useCallback(() => {
    if (!editingAddressId) return;
    const data = addressToCreatePayload(address);
    onUpdateAddress(editingAddressId, data);
    setEditingAddressId(null);
    setShowForm(false);
  }, [editingAddressId, address, onUpdateAddress]);

  const handleCancelEdit = useCallback(() => {
    setEditingAddressId(null);
    setShowForm(false);
  }, []);

  const handleDeleteConfirm = useCallback(
    (id: number) => {
      onDeleteAddress(id);
      setShowDeleteConfirmId(null);
      if (selectedAddressId === id) {
        setShowForm(true);
        onNewAddress();
      }
    },
    [onDeleteAddress, onNewAddress, selectedAddressId],
  );

  const handleSaveNewAddress = useCallback(() => {
    const data = addressToCreatePayload(address);
    onSaveNewAddress(data);
    setShowForm(false);
  }, [address, onSaveNewAddress]);

  return (
    <Card className="space-y-3">
      <h2 className="text-lg font-semibold text-zinc-900">Entrega</h2>

      {hasSavedAddresses ? (
        <div className="space-y-2">
          {isLoadingAddresses ? (
            <p className="flex items-center gap-2 text-sm text-zinc-500">
              <Spinner /> Carregando enderecos...
            </p>
          ) : (
            savedAddresses.map((addr) => {
              const fullName = [addr.first_name, addr.last_name].filter(Boolean).join(" ");
              const isSelected = selectedAddressId === addr.id && !editingAddressId;

              return (
                <div key={addr.id}>
                  <label
                    className={cn(
                      "flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition-colors",
                      isSelected ? "border-emerald-500 bg-emerald-50" : "border-zinc-200",
                    )}
                  >
                    <input
                      type="radio"
                      name="saved_address"
                      checked={isSelected}
                      onChange={() => handleSelectAddress(addr)}
                      className="mt-0.5"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-zinc-900">
                        {fullName}{addr.title ? ` - ${addr.title}` : ""}
                      </p>
                      <p className="truncate text-sm text-zinc-600">
                        {[addr.line1, addr.line2, addr.line4, addr.city, addr.state]
                          .filter(Boolean).join(", ")}
                      </p>
                      {addr.postcode ? (
                        <p className="text-xs text-zinc-500">CEP: {addr.postcode}</p>
                      ) : null}
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      {addr.is_default_for_shipping ? (
                        <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-700">
                          Principal
                        </span>
                      ) : null}
                      <button
                        type="button"
                        onClick={(e) => { e.preventDefault(); handleEditAddress(addr); }}
                        className="rounded p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"
                        title="Editar"
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M17 3a2.85 2.85 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/>
                        </svg>
                      </button>
                      {showDeleteConfirmId === addr.id ? (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={(e) => { e.preventDefault(); handleDeleteConfirm(addr.id); }}
                            className="rounded p-1 text-red-500 hover:bg-red-50"
                            disabled={isDeletingAddress}
                          >
                            {isDeletingAddress ? <Spinner className="h-4 w-4" /> : (
                              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M5 12h14"/>
                              </svg>
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={(e) => { e.preventDefault(); setShowDeleteConfirmId(null); }}
                            className="rounded p-1 text-zinc-400 hover:bg-zinc-100"
                          >
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                              <path d="M18 6 6 18"/><path d="m6 6 12 12"/>
                            </svg>
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={(e) => { e.preventDefault(); setShowDeleteConfirmId(addr.id); }}
                          className="rounded p-1 text-zinc-400 hover:bg-zinc-100 hover:text-red-500"
                          title="Remover"
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M3 6h18"/>
                            <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/>
                            <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>
                          </svg>
                        </button>
                      )}
                    </div>
                  </label>
                </div>
              );
            })
          )}

          <label
            className={cn(
              "flex cursor-pointer items-center gap-3 rounded-lg border p-3 transition-colors",
              selectedAddressId === null && !editingAddressId
                ? "border-emerald-500 bg-emerald-50"
                : "border-zinc-200 hover:border-zinc-300",
            )}
          >
            <input
              type="radio"
              name="saved_address"
              checked={selectedAddressId === null && !editingAddressId}
              onChange={handleNewAddress}
            />
            <span className="text-sm font-medium text-zinc-700">Usar um novo endereco</span>
          </label>
        </div>
      ) : (
        <p className="text-sm text-zinc-500">
          Nenhum endereco salvo. Preencha os dados abaixo.
        </p>
      )}

      {showForm ? (
        <div className="space-y-3">
          <h3 className="text-base font-semibold text-zinc-900">
            {editingAddressId ? "Editar endereco" : "Novo endereco"}
          </h3>
          <AddressForm
            address={address}
            postcodeLookup={postcodeLookup}
            guestEmail={guestEmail}
            userEmail={userEmail}
            isAuthenticated={isAuthenticated}
            onAddressChange={onAddressChange}
            onPostcodeLookupChange={onPostcodeLookupChange}
            onGuestEmailChange={onGuestEmailChange}
          />
          {editingAddressId ? (
            <div className="flex justify-end gap-3">
              <Button type="button" variant="secondary" onClick={handleCancelEdit}>Cancelar</Button>
              <Button type="button" onClick={handleSaveEdit} disabled={isSavingAddress}>
                {isSavingAddress ? "Salvando..." : "Salvar alteracoes"}
              </Button>
            </div>
          ) : isAddressComplete && !hasSavedAddresses ? (
            <div className="flex justify-end">
              <Button type="button" variant="secondary" onClick={handleSaveNewAddress} disabled={isSavingAddress}>
                {isSavingAddress ? "Salvando..." : "Salvar endereco na minha conta"}
              </Button>
            </div>
          ) : null}
        </div>
      ) : selectedAddressId !== null ? (
        <div className="space-y-1">
          <p className="text-sm font-medium text-zinc-900">{address.full_name}</p>
          <p className="text-sm text-zinc-700">
            {address.street}{address.number ? `, ${address.number}` : ""}
            {address.bairro ? ` - ${address.bairro}` : ""}
          </p>
          <p className="text-sm text-zinc-700">
            {address.city}{address.state ? ` - ${address.state}` : ""}
          </p>
          <p className="text-sm text-zinc-500">CEP: {address.cep}</p>
        </div>
      ) : null}
    </Card>
  );
}
