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

// --- Confirmation dialog with password requirement for deletions ---
export const showConfirm = async (
  title: string,
  text: string,
  confirmButtonText: string = "Delete",
  requirePassword: boolean = true
): Promise<{ isConfirmed: boolean; password?: string }> => {
  if (requirePassword) {
    const result = await SwalDefault.fire({
      title,
      text,
      icon: "warning",
      iconColor: "#d9534f",
      input: "password",
      inputPlaceholder: "Enter password",
      inputAttributes: {
        autocapitalize: "off",
        autocorrect: "off",
        autocomplete: "current-password",
      },
      showCancelButton: true,
      confirmButtonText,
      cancelButtonText: "Cancel",
      reverseButtons: true,
      showLoaderOnConfirm: true,
      allowOutsideClick: () => !Swal.isLoading(),
      preConfirm: async (password) => {
        if (!password || password.trim() === "") {
          Swal.showValidationMessage("Password is required.");
          return false;
        }

        // Verify password against backend if user is logged in
        const userStr = localStorage.getItem("user");
        if (userStr) {
          try {
            const user = JSON.parse(userStr);
            const email = user.email || user.username;
            const role = user.role === "admin" ? "admin" : "user";
            const endpoint = role === "admin" ? "/admin/log" : "/user/log";
            const apiUrl =
              import.meta.env.VITE_API_URL ||
              (globalThis as any).process?.env?.REACT_APP_API_URL ||
              "";

            const token = localStorage.getItem("token");
            const headers: HeadersInit = {
              "Content-Type": "application/json",
              "ngrok-skip-browser-warning": "true",
            };
            if (token) {
              headers["Authorization"] = `Bearer ${token}`;
            }

            if (email) {
              const res = await fetch(`${apiUrl}${endpoint}`, {
                method: "POST",
                headers,
                credentials: "include",
                body: JSON.stringify({ email, password }),
              });

              if (!res.ok) {
                let errMessage = "Incorrect password.";
                try {
                  const data = await res.json();
                  errMessage = data.message || errMessage;
                } catch {}
                Swal.showValidationMessage(errMessage);
                return false;
              }
            }
          } catch (e: any) {
            Swal.showValidationMessage(e.message || "Password verification failed.");
            return false;
          }
        }
        return password;
      },
    });

    return {
      isConfirmed: result.isConfirmed,
      password: result.value,
    };
  }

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
    reverseButtons: true,
  }).then((result) => ({
    isConfirmed: result.isConfirmed,
  }));
};