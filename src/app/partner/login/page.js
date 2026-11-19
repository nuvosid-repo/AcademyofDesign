import PortalLogin from "@/components/portal/PortalLogin";

export default function PartnerLoginPage() {
  return (
    <PortalLogin
      brand="Hiring Partner"
      requiredRole="partner"
      redirectTo="/partner/dashboard"
      variant="light"
      hint="Access provided by Nuvosid Academy of Design. Contact the admin for credentials."
    />
  );
}
