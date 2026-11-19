import { SessionProvider } from "@/context/SessionContext";
import { ThemeProvider } from "@/context/ThemeContext";
import { ConfirmProvider } from "@/components/portal/ConfirmDialog";
import { ToastProvider } from "@/components/portal/ToastProvider";

// Hiring-partner portal root: session + theme + confirm dialog + toasts, kept
// separate from the student/admin portals (its own token scope).
export default function PartnerLayout({ children }) {
  return (
    <ThemeProvider>
      <SessionProvider>
        <ConfirmProvider>
          <ToastProvider>{children}</ToastProvider>
        </ConfirmProvider>
      </SessionProvider>
    </ThemeProvider>
  );
}
