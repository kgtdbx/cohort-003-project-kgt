import { useState } from "react";
import { Star } from "lucide-react";
import { cn } from "~/lib/utils";

export function StarRatingDisplay({
  average,
  count,
  size = "sm",
}: {
  average: number | null;
  count: number;
  size?: "sm" | "md";
}) {
  if (count === 0) return null;

  const iconSize = size === "sm" ? "size-3.5" : "size-4";
  const textSize = size === "sm" ? "text-xs" : "text-sm";

  return (
    <div className={cn("flex items-center gap-1", textSize)}>
      <div className="flex items-center">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={cn(
              iconSize,
              star <= Math.round(average ?? 0)
                ? "fill-yellow-400 text-yellow-400"
                : "text-muted-foreground/40"
            )}
          />
        ))}
      </div>
      <span className="text-muted-foreground">
        {average?.toFixed(1)} ({count})
      </span>
    </div>
  );
}

export function StarRatingInput({
  currentRating,
  onRate,
  disabled,
}: {
  currentRating: number | null;
  onRate: (rating: number) => void;
  disabled?: boolean;
}) {
  const [hovered, setHovered] = useState<number | null>(null);
  const displayRating = hovered ?? currentRating ?? 0;

  return (
    <div className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          disabled={disabled}
          className="p-0.5 disabled:cursor-not-allowed"
          onMouseEnter={() => setHovered(star)}
          onMouseLeave={() => setHovered(null)}
          onClick={() => onRate(star)}
        >
          <Star
            className={cn(
              "size-6 transition-colors",
              star <= displayRating
                ? "fill-yellow-400 text-yellow-400"
                : "text-muted-foreground/40 hover:text-yellow-300"
            )}
          />
        </button>
      ))}
      {currentRating && (
        <span className="ml-1 text-sm text-muted-foreground">
          Your rating: {currentRating}/5
        </span>
      )}
    </div>
  );
}
