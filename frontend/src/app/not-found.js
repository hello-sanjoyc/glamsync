"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";

export default function NotFound() {
    const router = useRouter();

    return (
        <section className="flex flex-col items-center justify-center h-screen bg-gray-50 text-center px-6">
            <h1 className="text-7xl font-extrabold text-purple-600 mb-4">404</h1>
            <h2 className="text-2xl font-semibold text-gray-800 mb-2">
                Page Not Found
            </h2>
            <p className="text-gray-500 mb-8">
                Oops! The page you&apos;re looking for doesn&apos;t exist or
                has been moved.
            </p>
            <div className="flex flex-col sm:flex-row gap-4">
                <Link
                    href="/"
                    className="flex items-center gap-2 bg-purple-600 text-white px-6 py-3 rounded-lg hover:bg-purple-700 transition-all"
                >
                    <ArrowLeft className="w-4 h-4" />
                    Go Back Home
                </Link>

                <Link
                    href="#" onClick={() => router.back()}
                    className="flex items-center gap-2 bg-purple-300 text-gray-600 px-6 py-3 rounded-lg hover:bg-purple-200 transition-all"
                >
                    <ArrowLeft className="w-4 h-4" />
                    Go to Previous Page
                </Link>
            </div>
        </section>
    );
}
