export type ProofStat = { value: string; label: string; source: string; asOf: string; verified: boolean };
export type ProofTestimonial = { quote: string; name: string; role: string; city: string; instagram: string; photo: string; source: string; asOf: string; verified: boolean };
export type ProofLogo = { name: string; src: string; href: string; source: string; asOf: string; verified: boolean };

// TODO(owner): Provide dated evidence and permission before enabling any claim.
export const STATS: ProofStat[] = [
  { value: "2.5k+", label: "Artists onboarded", source: "", asOf: "", verified: false },
  { value: "140k", label: "Bookings processed", source: "", asOf: "", verified: false },
  { value: "38%", label: "Average no-show drop", source: "", asOf: "", verified: false },
  { value: "400", label: "Artists interviewed", source: "", asOf: "", verified: false },
];
export const TESTIMONIALS: ProofTestimonial[] = [
  { quote: "Glamsync has made my everyday so much calmer.", name: "Riya Mehta", role: "Makeup artist", city: "", instagram: "", photo: "", source: "", asOf: "", verified: false },
  { quote: "The reminders alone have saved me hours every week.", name: "Anjali Kapoor", role: "Bridal makeup artist", city: "", instagram: "", photo: "", source: "", asOf: "", verified: false },
  { quote: "Everything feels effortless.", name: "Simran Kaur", role: "Studio owner", city: "", instagram: "", photo: "", source: "", asOf: "", verified: false },
];
export const LOGOS: ProofLogo[] = ["LAKMÉ", "NYKAA", "MAC", "BOBBI BROWN", "Huda Beauty"].map(name => ({ name, src: "", href: "", source: "", asOf: "", verified: false }));
export const verifiedStats = STATS.filter(item => item.verified && item.source && item.asOf);
export const verifiedTestimonials = TESTIMONIALS.filter(item => item.verified && item.source && item.asOf);
export const verifiedLogos = LOGOS.filter(item => item.verified && item.source && item.asOf && item.src);
