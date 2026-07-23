import { motion } from "framer-motion";

// Three waveform "personalities" - the line's shape and speed encode urgency,
// echoing how a real vitals monitor changes character under stress.
const WAVEFORMS = {
  routine:
    "M0,40 C30,40 30,20 60,20 C90,20 90,40 120,40 C150,40 150,20 180,20 C210,20 210,40 240,40",
  urgent:
    "M0,40 C15,40 20,10 30,40 C40,55 50,10 60,40 C75,40 80,10 90,40 C100,55 110,10 120,40 C135,40 140,10 150,40 C160,55 170,10 180,40 C195,40 200,10 210,40 C220,55 230,10 240,40",
  emergency:
    "M0,40 L10,40 L15,5 L20,70 L25,40 L45,40 L50,10 L55,68 L60,40 L80,40 L85,5 L90,70 L95,40 L115,40 L120,40 L125,5 L130,70 L135,40 L155,40 L160,10 L165,68 L170,40 L190,40 L195,5 L200,70 L205,40 L225,40 L230,10 L235,68 L240,40",
};

const SPEED = { routine: 5, urgent: 2.6, emergency: 1.1 };
const STROKE = {
  routine: "var(--color-success)",
  urgent: "var(--color-gold)",
  emergency: "var(--color-urgent)",
};

export default function PulseLine({ urgency = "routine", height = 90 }) {
  const path = WAVEFORMS[urgency] || WAVEFORMS.routine;
  const color = STROKE[urgency] || STROKE.routine;
  const duration = SPEED[urgency] || SPEED.routine;

  return (
    <div
      className="relative w-full overflow-hidden rounded-2xl bg-[var(--color-ink)]"
      style={{ height }}
      role="img"
      aria-label={`Vitals indicator showing ${urgency} status`}
    >
      <svg
        viewBox="0 0 240 80"
        className="absolute inset-0 h-full w-full opacity-10"
        preserveAspectRatio="xMidYMid meet"
      >
        <line x1="0" y1="40" x2="240" y2="40" stroke="white" strokeDasharray="4 6" />
      </svg>
      <motion.svg
        viewBox="0 0 240 80"
        className="absolute inset-0 h-full"
        style={{ width: "200%" }}
        preserveAspectRatio="xMidYMid slice"
        animate={{ x: ["0%", "-50%"] }}
        transition={{ duration, repeat: Infinity, ease: "linear" }}
      >
        <path d={path} fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        <g transform="translate(240, 0)">
          <path d={path} fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      </motion.svg>
    </div>
  );
}
