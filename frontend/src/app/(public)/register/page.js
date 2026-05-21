import LeftPanel from "./LeftPanel";
import RegisterFormClient from "./RegisterClient.js";

export const metadata = {
    title: "Register | GlamSync",
    description: "Create your GlamSync account securely.",
};

export default function RegisterPage() {
    return (
        <div className="bg-[#fbf3ed] pt-[94px] text-[#250019]">
            <div className="mx-auto grid min-h-[calc(100vh-94px)] w-full max-w-[1416px] items-start gap-10 px-8 py-16 lg:grid-cols-[0.84fr_1.16fr] lg:py-24">
                <div className="lg:sticky lg:top-[118px]">
                    <LeftPanel />
                </div>
                <div>
                    <RegisterFormClient />
                </div>
            </div>
        </div>
    );
}
