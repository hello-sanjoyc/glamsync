import LeftPanel from "./LeftPanel";
import RegisterFormClient from "./RegisterClient.js";

export const metadata = {
    title: "Register | BeautiCal",
    description: "Create your BeautiCal account securely.",
};

console.log("RegisterPage: rendered on server");
export default function RegisterPage() {
    return (
        <div className="relative min-h-screen overflow-hidden bg-gradient-to-br from-pink-50 via-white to-purple-50">
            {/* dreamy lighting accents */}
            <div className="pointer-events-none absolute -left-10 top-20 h-64 w-64 rounded-[45%] bg-gradient-to-br from-fuchsia-100 via-white to-orange-100 opacity-70 blur-3xl" />
            <div className="pointer-events-none absolute right-4 top-40 h-72 w-72 rounded-[50%] bg-gradient-to-br from-purple-200 via-fuchsia-100 to-sky-100 opacity-80 blur-[140px]" />
            <div className="pointer-events-none absolute inset-x-1/4 bottom-10 hidden h-60 rounded-[40%] bg-gradient-to-br from-amber-100 via-white to-pink-100 opacity-70 blur-[120px] lg:block" />

            {/* floating product notes */}
            <div className="pointer-events-none absolute left-6 top-1/3 hidden rotate-6 rounded-3xl bg-white/70 px-4 py-3 text-xs font-semibold text-fuchsia-600 shadow-lg shadow-purple-200 lg:flex">
                ✨ Bridal glam board ready
            </div>
            <div className="pointer-events-none absolute right-10 top-16 hidden -rotate-6 rounded-full bg-white/80 px-4 py-2 text-xs font-semibold text-purple-500 shadow-md shadow-pink-200 md:flex">
                🎨 Fresh palette swatches
            </div>
            <div className="pointer-events-none absolute right-16 bottom-24 hidden rotate-3 rounded-2xl bg-white/75 px-4 py-2 text-xs font-semibold text-rose-500 shadow-lg shadow-amber-100 xl:flex">
                💋 Satin gloss lineup
            </div>

            <div className="relative mx-auto flex min-h-screen max-w-6xl flex-col justify-center px-4 py-12">
                <div className="grid items-center gap-10 lg:grid-cols-[1.05fr_0.95fr]">
                    {/* Left Panel (Server Rendered) */}
                    <LeftPanel />

                    {/* Right Panel (Client Rendered) */}
                    <div className="relative">
                        <div className="pointer-events-none absolute -inset-6 -z-10 rounded-[32px] bg-gradient-to-r from-purple-200/40 via-rose-100/40 to-amber-100/40 blur-3xl" />
                        <RegisterFormClient />
                    </div>
                </div>
            </div>
        </div>
    );
}
