"use client";

import dynamic from "next/dynamic";

// Dynamically import RegisterForm only on the client
const RegisterForm = dynamic(() => import("./RegisterForm"), {
    ssr: false,
    loading: () => (
        <div className="bg-white rounded-xl px-8 py-12 w-full text-center text-slate-600">
            Loading form...
        </div>
    ),
});
console.log("RegisterFormClient: running on client");
export default function RegisterFormClient() {
    return <RegisterForm />;
}