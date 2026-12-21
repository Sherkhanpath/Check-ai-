"use client";
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Button } from "@/components/ui/button";

const ScrollerContext = createContext<{
  viewport: HTMLDivElement | null;
  stick: boolean;
}>({ viewport: null, stick: true });

export function MessageScrollerProvider({
  autoScroll = true,
  children,
}: {
  autoScroll?: boolean;
  children: ReactNode;
}) {
  const [viewport, setViewport] = useState<HTMLDivElement | null>(null);
  const [stick, setStick] = useState(true);
  return (
    <ScrollerContext.Provider value={{ viewport, stick: autoScroll && stick }}>
      <MessageScrollerBridge setViewport={setViewport} setStick={setStick}>
        {children}
      </MessageScrollerBridge>
    </ScrollerContext.Provider>
  );
}

function MessageScrollerBridge({
  children,
  setViewport,
  setStick,
}: {
  children: ReactNode;
  setViewport: (node: HTMLDivElement | null) => void;
  setStick: (value: boolean) => void;
}) {
  return (
    <div
      className="contents"
      data-slot="message-scroller-provider"
      ref={(node) => {
        const viewport = node?.querySelector<HTMLDivElement>("[data-slot=message-scroller-viewport]");
        setViewport(viewport || null);
      }}
    >
      <StickTracker setStick={setStick} />
      {children}
    </div>
  );
}

function StickTracker({ setStick }: { setStick: (value: boolean) => void }) {
  const { viewport } = useContext(ScrollerContext);
  useEffect(() => {
    if (!viewport) return;
    const onScroll = () => {
      const distance = viewport.scrollHeight - viewport.scrollTop - viewport.clientHeight;
      setStick(distance < 48);
    };
    viewport.addEventListener("scroll", onScroll);
    return () => viewport.removeEventListener("scroll", onScroll);
  }, [viewport, setStick]);
  return null;
}

export function MessageScroller({ children }: { children: ReactNode }) {
  return <div className="relative flex min-h-0 flex-1 flex-col">{children}</div>;
}

export function MessageScrollerViewport({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const { stick } = useContext(ScrollerContext);
  useEffect(() => {
    if (!stick || !ref.current) return;
    ref.current.scrollTop = ref.current.scrollHeight;
  });
  return (
    <div
      ref={ref}
      data-slot="message-scroller-viewport"
      className="min-h-0 flex-1 overflow-y-auto"
    >
      {children}
    </div>
  );
}

export function MessageScrollerContent({ children }: { children: ReactNode }) {
  return <div className="space-y-5 px-1 py-4">{children}</div>;
}

export function MessageScrollerItem({
  messageId,
  scrollAnchor,
  children,
}: {
  messageId: string;
  scrollAnchor?: boolean;
  children: ReactNode;
}) {
  return (
    <div data-message-id={messageId} data-scroll-anchor={scrollAnchor ? "true" : undefined}>
      {children}
    </div>
  );
}

export function MessageScrollerButton() {
  const { viewport } = useContext(ScrollerContext);
  return (
    <Button
      variant="outline"
      className="absolute bottom-3 right-3"
      onClick={() => {
        if (viewport) viewport.scrollTop = viewport.scrollHeight;
      }}
    >
      Latest
    </Button>
  );
}
