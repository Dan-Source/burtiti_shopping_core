"use client";

import { Toaster } from "sonner";

function SonnerToast() {
  return (
    <Toaster
      richColors
      position="bottom-right"
      toastOptions={{
        className: "font-sans",
      }}
    />
  );
}

export { SonnerToast };
