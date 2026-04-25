import { Star, StarHalf } from "lucide-react";

export default function RatingStars({ rating = 0 }) {
    return (
        <div className="flex items-center">
            {[...Array(5)].map((_, i) => {
                const full = i + 1 <= Math.floor(rating);
                const half = !full && i < rating;
                return full ? (
                    <Star key={i} className="w-5 h-5 text-yellow-400 fill-yellow-400" />
                    ) : half ? (
                    <StarHalf
                        key={i}
                        className="w-5 h-5 text-yellow-400 fill-yellow-400"
                    />
                ) : (
                    <Star key={i} className="w-5 h-5 text-gray-300" />
                );
            })}
        </div>
    );
}
