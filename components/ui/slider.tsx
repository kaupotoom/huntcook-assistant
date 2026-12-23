"use client";

import { Slider as SliderPrimitive } from "radix-ui";

export function Slider({
  label,
  hint,
  value,
  onChange,
  onCommit,
}: {
  label: string;
  hint: string;
  value: number;
  onChange: (value: number) => void;
  onCommit: (value: number) => void;
}) {
  return (
    <div>
      <div className="flex items-baseline justify-between text-sm">
        <span className="font-medium">{label}</span>
        <output className="font-medium tabular-nums">{value.toFixed(1)}</output>
      </div>
      <SliderPrimitive.Root
        value={[value]}
        onValueChange={([next]) => onChange(next)}
        onValueCommit={([next]) => onCommit(next)}
        min={0}
        max={1}
        step={0.1}
        className="relative flex h-10 touch-none items-center select-none"
      >
        <SliderPrimitive.Track className="relative h-1.5 grow rounded-full bg-border">
          <SliderPrimitive.Range className="absolute h-full rounded-full bg-primary" />
        </SliderPrimitive.Track>
        <SliderPrimitive.Thumb
          aria-label={label}
          className="block size-5 cursor-grab rounded-full border-2 border-primary bg-card outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        />
      </SliderPrimitive.Root>
      <p className="text-sm text-muted-foreground">{hint}</p>
    </div>
  );
}
