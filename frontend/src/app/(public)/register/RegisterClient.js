"use client";

import dynamic from "next/dynamic";

// Dynamically import RegisterForm only on the client
const RegisterForm = dynamic(() => import("./RegisterForm"), {
    ssr: false,
    loading: () => (
        <div className="w-full border border-[#efb7a7] bg-[#fbf3ed] px-8 py-12 text-center text-[16px] font-medium text-[#8a3c64]">
            Loading form...
        </div>
    ),
});
export default function RegisterFormClient() {
    return <RegisterForm />;
}
