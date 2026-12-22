import { AuthForm } from "@/components/public/AuthForm";
import { pageMetadata } from "@/lib/seo";
import { JsonLd } from "@/components/json-ld";
import { graph } from "@/lib/schema";
export const metadata = pageMetadata("/login", "Sign In to Your GlamSync Workspace", "Access your GlamSync booking and studio workspace for makeup artists. This frontend demonstration uses a local sample account.", false);
export default function LoginPage() { return <><JsonLd data={graph()}/><AuthForm mode="login"/></>; }
