import { ForgotForm } from "@/components/public/LeadForm";
import { pageMetadata } from "@/lib/seo";
import { JsonLd } from "@/components/json-ld";
import { graph } from "@/lib/schema";
export const metadata = pageMetadata("/forgot-password", "Reset Your GlamSync Password", "Request access help for your GlamSync studio account. Password reset delivery is not connected in this frontend demonstration.", false);
export default function ForgotPasswordPage() { return <><JsonLd data={graph()}/><ForgotForm/></>; }
