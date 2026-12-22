import { PublicNavbar } from "@/components/public/PublicNavbar";
import { PublicFooter } from "@/components/public/PublicFooter";
export default function PublicLayout({ children }: { children: React.ReactNode }) { return <><PublicNavbar/><main id="main-content">{children}</main><PublicFooter/></>; }
