// src/app/(public)/layout.js
import { Suspense } from "react";
import Header from "@/components/public/Header";
import Footer from "@/components/public/Footer";

export default function PublicLayout({ children }) {
    return (
        <>
            <Suspense fallback={<div />}>
                <Header />
            </Suspense>
            <main>{children}</main>
            <Footer />
        </>
    );
}
