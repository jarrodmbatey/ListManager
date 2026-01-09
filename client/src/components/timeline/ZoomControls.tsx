import { Button } from "@/components/ui/button";
import { ZoomIn, ZoomOut, RotateCcw } from "lucide-react";

interface ZoomControlsProps {
  zoom: number;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onReset: () => void;
  minZoom?: number;
  maxZoom?: number;
}

export function ZoomControls({ 
  zoom, 
  onZoomIn, 
  onZoomOut, 
  onReset,
  minZoom = 1,
  maxZoom = 5
}: ZoomControlsProps) {
  return (
    <div className="flex items-center gap-1" data-testid="zoom-controls">
      <Button
        variant="outline"
        size="icon"
        onClick={onZoomOut}
        disabled={zoom <= minZoom}
        data-testid="button-zoom-out"
        aria-label="Zoom out"
      >
        <ZoomOut className="h-4 w-4" />
      </Button>
      <Button
        variant="outline"
        size="sm"
        onClick={onReset}
        className="min-w-[60px] text-xs"
        data-testid="button-zoom-reset"
      >
        <RotateCcw className="h-3 w-3 mr-1" />
        {Math.round(zoom * 100)}%
      </Button>
      <Button
        variant="outline"
        size="icon"
        onClick={onZoomIn}
        disabled={zoom >= maxZoom}
        data-testid="button-zoom-in"
        aria-label="Zoom in"
      >
        <ZoomIn className="h-4 w-4" />
      </Button>
    </div>
  );
}
