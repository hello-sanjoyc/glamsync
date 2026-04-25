"use client";

import dynamic from "next/dynamic";

// Dynamically import the form client-side only
const RegisterForm = dynamic(() => import("./RegisterForm"), {
    ssr: false,
    loading: () => (
        <div className="bg-white rounded-xl px-8 py-12 w-full text-center text-slate-600">
            Loading registration form...
        </div>
    ),
});

export default function RegisterClientWrapper() {
    return <RegisterForm />;
}