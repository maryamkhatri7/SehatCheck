import { useEffect, useState } from "react";
import { motion, useMotionValue, useSpring, useVelocity, useTransform } from "framer-motion";

export default function CustomCursor() {
  const [isTouch, setIsTouch] = useState(true);
  const [hovering, setHovering] = useState(false);
  const [label, setLabel] = useState("");
  const [textMode, setTextMode] = useState(false);
  const [visible, setVisible] = useState(false);

  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const springX = useSpring(x, { damping: 25, stiffness: 300, mass: 0.5 });
  const springY = useSpring(y, { damping: 25, stiffness: 300, mass: 0.5 });

  const velocityX = useVelocity(springX);
  const stretch = useTransform(velocityX, [-1500, 0, 1500], [1.6, 1, 1.6]);
  const skew = useTransform(velocityX, [-1500, 0, 1500], [-12, 0, 12]);

  // Elements whose text content the cursor should read as "plain text"
  // (shows an I-beam, like a native text cursor) rather than "interactive".
  const TEXT_SELECTOR = "p, h1, h2, h3, h4, h5, h6, span, li, label, td, th, blockquote";
  // Text-entry fields get the same I-beam — you're about to type, not click.
  const TYPING_SELECTOR =
    "textarea, input:not([type=checkbox]):not([type=radio]):not([type=submit]):not([type=button]):not([type=file]):not([type=range]):not([type=color])";
  const INTERACTIVE_SELECTOR =
    "a, button, select, input[type=checkbox], input[type=radio], input[type=submit], input[type=button], [role='button'], [data-cursor], label:has(input)";

  useEffect(() => {
    const isCoarse = window.matchMedia("(pointer: coarse)").matches;
    setIsTouch(isCoarse);
    if (isCoarse) return;

    const move = (e) => {
      x.set(e.clientX);
      y.set(e.clientY);
      if (!visible) setVisible(true);

      const typing = e.target.closest(TYPING_SELECTOR);
      if (typing) {
        setHovering(false);
        setLabel("");
        setTextMode(true);
        return;
      }

      const interactive = e.target.closest(INTERACTIVE_SELECTOR);
      if (interactive) {
        setHovering(true);
        setTextMode(false);
        setLabel(interactive.getAttribute("data-cursor") || "");
        return;
      }

      setHovering(false);
      setLabel("");

      // Only treat it as "text" if the element has real, direct text to read.
      const textEl = e.target.closest(TEXT_SELECTOR);
      const hasText = textEl && textEl.textContent && textEl.textContent.trim().length > 0;
      setTextMode(Boolean(hasText));
    };

    const leave = () => setVisible(false);

    window.addEventListener("mousemove", move);
    document.documentElement.addEventListener("mouseleave", leave);
    return () => {
      window.removeEventListener("mousemove", move);
      document.documentElement.removeEventListener("mouseleave", leave);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (isTouch) return null;

  if (textMode) {
    return (
      <motion.div
        className="pointer-events-none fixed left-0 top-0 z-[200] rounded-full mix-blend-difference"
        style={{ x: springX, y: springY, translateX: "-50%", translateY: "-50%" }}
        animate={{ opacity: visible ? 1 : 0, height: 22, width: 2.5, backgroundColor: "#ffffff" }}
        transition={{ duration: 0.15 }}
      />
    );
  }

  return (
    <motion.div
      className="pointer-events-none fixed left-0 top-0 z-[200] flex items-center justify-center rounded-full mix-blend-difference"
      style={{
        x: springX,
        y: springY,
        translateX: "-50%",
        translateY: "-50%",
        scaleX: stretch,
        skewX: skew,
      }}
      animate={{
        width: hovering ? 48 : 16,
        height: hovering ? 48 : 16,
        opacity: visible ? 1 : 0,
        backgroundColor: "#ffffff",
      }}
      transition={{ width: { duration: 0.25 }, height: { duration: 0.25 }, opacity: { duration: 0.15 } }}
    >
      {label && (
        <span className="select-none text-[10px] font-medium uppercase tracking-wide text-black">
          {label}
        </span>
      )}
    </motion.div>
  );
}
