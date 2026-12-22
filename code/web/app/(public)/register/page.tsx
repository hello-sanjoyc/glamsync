import { AuthForm } from "@/components/public/AuthForm";
import { pageMetadata } from "@/lib/seo";
import { JsonLd } from "@/components/json-ld";
import { graph } from "@/lib/schema";
export const metadata = pageMetadata("/register", "Register for GlamSync", "Create a GlamSync account to explore booking and studio tools for independent makeup artists. Registration in this repository is a frontend demonstration.", false);
export default function RegisterPage() { return <><JsonLd data={graph()}/><AuthForm mode="register"/></>; }
