import { Toaster as SonnerToaster } from "sonner";

/**
 * Application toast container powered by sonner.
 */
function ToastProvider({ theme = "light" }) {
  return (
    <SonnerToaster
      position="bottom-right"
      richColors
      closeButton
      theme={theme}
    />
  );
}

export default ToastProvider;
