import { useCallback, useRef, useState } from "react";

interface LongPressOptions {
  onLongPress: (e: React.TouchEvent | React.MouseEvent) => void;
  onClick?: (e: React.TouchEvent | React.MouseEvent) => void;
  onDoubleClick?: (e: React.TouchEvent | React.MouseEvent) => void;
  delay?: number;
  shouldPreventDefault?: boolean;
}

interface LongPressResult {
  onMouseDown: (e: React.MouseEvent) => void;
  onMouseUp: (e: React.MouseEvent) => void;
  onMouseLeave: (e: React.MouseEvent) => void;
  onTouchStart: (e: React.TouchEvent) => void;
  onTouchEnd: (e: React.TouchEvent) => void;
}

export function useLongPress({
  onLongPress,
  onClick,
  onDoubleClick,
  delay = 400,
  shouldPreventDefault = true,
}: LongPressOptions): LongPressResult {
  const [longPressTriggered, setLongPressTriggered] = useState(false);
  const timeout = useRef<NodeJS.Timeout | null>(null);
  const target = useRef<EventTarget | null>(null);
  const lastTap = useRef<number>(0);
  const clickTimeout = useRef<NodeJS.Timeout | null>(null);

  const start = useCallback(
    (e: React.TouchEvent | React.MouseEvent) => {
      if (shouldPreventDefault && e.target) {
        (e.target as HTMLElement).addEventListener("contextmenu", preventDefault);
        target.current = e.target;
      }

      timeout.current = setTimeout(() => {
        onLongPress(e);
        setLongPressTriggered(true);
      }, delay);
    },
    [onLongPress, delay, shouldPreventDefault]
  );

  const clear = useCallback(
    (e: React.TouchEvent | React.MouseEvent, shouldTriggerClick = true) => {
      if (timeout.current) {
        clearTimeout(timeout.current);
        timeout.current = null;
      }

      if (shouldTriggerClick && !longPressTriggered) {
        const now = Date.now();
        const timeSinceLastTap = now - lastTap.current;

        if (onDoubleClick && timeSinceLastTap < 300 && timeSinceLastTap > 0) {
          if (clickTimeout.current) {
            clearTimeout(clickTimeout.current);
            clickTimeout.current = null;
          }
          onDoubleClick(e);
          lastTap.current = 0;
        } else {
          lastTap.current = now;
          if (onClick) {
            clickTimeout.current = setTimeout(() => {
              onClick(e);
            }, onDoubleClick ? 300 : 0);
          }
        }
      }

      setLongPressTriggered(false);

      if (shouldPreventDefault && target.current) {
        (target.current as HTMLElement).removeEventListener("contextmenu", preventDefault);
      }
    },
    [onClick, onDoubleClick, longPressTriggered, shouldPreventDefault]
  );

  return {
    onMouseDown: (e: React.MouseEvent) => start(e),
    onMouseUp: (e: React.MouseEvent) => clear(e),
    onMouseLeave: (e: React.MouseEvent) => clear(e, false),
    onTouchStart: (e: React.TouchEvent) => start(e),
    onTouchEnd: (e: React.TouchEvent) => clear(e),
  };
}

function preventDefault(e: Event) {
  e.preventDefault();
}
