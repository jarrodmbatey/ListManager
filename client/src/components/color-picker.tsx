import { useState } from "react";
import { defaultBlockColors } from "@shared/schema";
import { Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

interface ColorPickerProps {
  currentColor: string;
  onSelectColor: (color: string) => void;
  onClose: () => void;
}

export function ColorPicker({ currentColor, onSelectColor, onClose }: ColorPickerProps) {
  const [customColor, setCustomColor] = useState(currentColor);

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative bg-background rounded-t-2xl sm:rounded-2xl w-full sm:max-w-sm p-6 animate-in slide-in-from-bottom sm:slide-in-from-bottom-0 sm:zoom-in-95 duration-300">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-semibold">Choose Color</h3>
          <button
            onClick={onClose}
            className="p-2 rounded-md hover-elevate"
            data-testid="button-close-color-picker"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-5 gap-3 mb-6">
          {defaultBlockColors.map((color) => (
            <button
              key={color}
              onClick={() => {
                onSelectColor(color);
                onClose();
              }}
              className={cn(
                "w-12 h-12 rounded-lg flex items-center justify-center transition-transform",
                "hover:scale-110 focus:scale-110 focus:outline-none"
              )}
              style={{ backgroundColor: color }}
              data-testid={`color-option-${color}`}
            >
              {currentColor === color && (
                <Check className="w-5 h-5 text-white drop-shadow-md" />
              )}
            </button>
          ))}
        </div>

        <div className="space-y-3">
          <label className="text-sm font-medium">Custom Color</label>
          <div className="flex gap-3">
            <div className="relative flex-1">
              <Input
                type="text"
                value={customColor}
                onChange={(e) => setCustomColor(e.target.value)}
                placeholder="#000000"
                className="pr-12"
                data-testid="input-custom-color"
              />
              <div
                className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-md border"
                style={{ backgroundColor: customColor }}
              />
            </div>
            <input
              type="color"
              value={customColor}
              onChange={(e) => setCustomColor(e.target.value)}
              className="w-12 h-full cursor-pointer rounded-md border bg-transparent"
              data-testid="input-color-picker"
            />
          </div>
        </div>

        <div className="mt-6 flex gap-3">
          <Button variant="secondary" className="flex-1" onClick={onClose}>
            Cancel
          </Button>
          <Button
            className="flex-1"
            onClick={() => {
              onSelectColor(customColor);
              onClose();
            }}
            data-testid="button-apply-color"
          >
            Apply
          </Button>
        </div>
      </div>
    </div>
  );
}
