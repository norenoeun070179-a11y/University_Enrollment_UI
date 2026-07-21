import Swal from "sweetalert2";

// --- Classic + Cool theme mixin ---
const SwalDefault = Swal.mixin({
  // Smaller modal
  width: 400,
  padding: "1.5rem",
  background: "#faf8ff", // soft lavender-white
  color: "#1e1b2e",
  confirmButtonColor: "#2d2a5c",
  cancelButtonColor: "#8b8797",
  customClass: {
    popup: "rounded-2xl shadow-2xl border border-white/20",
    confirmButton: " font-medium px-6 py-2.5 rounded-full transition-all duration-300 hover:shadow-lg hover:scale-105",
    cancelButton: " font-medium px-6 py-2.5 rounded-full transition-all duration-300 hover:bg-gray-100 hover:scale-105",
    title: "font-medium text-2xl tracking-wide text-[#2d2a5c]",
    htmlContainer: "font-medium text-sm text-[#4a4560]",
    icon: "mt-2",
  },
  buttonsStyling: false,
  showCloseButton: true,
  closeButtonHtml: "✕",
  allowOutsideClick: false,
});

// --- Toast alert (mini, classic) ---
export const showAlert = (
  type: "success" | "error" | "warning" | "info",
  message: string
): void => {
  const colorMap = {
    success: "#4f8a6b",
    error: "#b13e4b",
    warning: "#c49b3f",
    info: "#3b6ea5",
  };

  // Use a smaller toast variant
  Swal.fire({
    icon: type,
    title: message,
    toast: true,
    position: "top",
    showConfirmButton: false,
    timer: 3000,
    timerProgressBar: true,
    width: 360,
    padding: "0.75rem 1rem",
    customClass: {
      popup: "rounded-xl shadow-xl border-l-4",
      title: "text-sm font-medium",
    },
    didOpen: (toast) => {
      toast.style.borderLeftColor = colorMap[type];
      toast.style.boxShadow = "0 12px 28px rgba(0,0,0,0.08)";
    },
  });
};

// --- Confirmation dialog (classic + cool) ---
export const showConfirm = (
  title: string,
  text: string,
  confirmButtonText: string
): Promise<{ isConfirmed: boolean }> => {
  return SwalDefault.fire({
    title,
    text,
    icon: "question",
    iconColor: "#6b5b8a",
    showCancelButton: true,
    confirmButtonText,
    cancelButtonText: "Cancel",
    confirmButtonColor: "#2d2a5c",
    cancelButtonColor: "#8b8797",
    focusCancel: false,
    // Additional classic details
    reverseButtons: true, // cancel on left, confirm on right – more classic
    didOpen: (modal) => {
      // Add subtle decorative line
      const titleEl = modal.querySelector<HTMLElement>(".swal2-title");
      if (titleEl) {
        titleEl.style.borderBottom = "2px solid #e5dee8";
        titleEl.style.paddingBottom = "0.5rem";
        titleEl.style.marginBottom = "0.75rem";
      }
      // Add a small flourish (optional)
      const iconEl = modal.querySelector<HTMLElement>(".swal2-icon");
      if (iconEl) {
        iconEl.style.border = "2px solid #d5cfe0";
        iconEl.style.borderRadius = "50%";
        iconEl.style.padding = "0.25rem";
      }
    },
  }).then((result) => ({
    isConfirmed: result.isConfirmed,
  }));
};