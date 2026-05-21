const services = [
    "Bookings",
    "Client CRM",
    "Invoicing",
    "Portfolio",
    "Inventory",
    "Marketing",
    "Contracts",
    "Reports",
];

const marqueeItems = [...services, ...services, ...services];

export default function ScrollingText() {
    return (
        <section
            className="overflow-hidden border-y border-[#e9b9ad] bg-[#f9e4da] py-10"
            aria-label="Visage platform capabilities"
        >
            <div className="scrolling-text-track flex w-max items-center">
                {marqueeItems.map((item, index) => (
                    <div
                        key={`${item}-${index}`}
                        className="flex items-center whitespace-nowrap"
                    >
                        <span className="font-serif text-[44px] font-light italic leading-none tracking-normal text-[#632274] sm:text-[54px]">
                            {item}
                        </span>
                        <span className="mx-12 text-[34px] font-normal leading-none text-[#e51669]">
                            ·
                        </span>
                    </div>
                ))}
            </div>
        </section>
    );
}
