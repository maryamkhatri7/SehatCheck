import { motion } from "framer-motion";
import { Card } from "../ui/Card";
import Input from "../ui/Input";
import Button from "../ui/Button";

const GENDERS = ["Male", "Female", "Other"];

export default function DemographicsStep({ age, gender, city, onChange, onBack, onContinue }) {
  return (
    <motion.div initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }}>
      <h1 className="font-display text-2xl font-semibold sm:text-3xl">A couple of quick details</h1>
      <p className="mt-2 text-sm text-[var(--color-ink-soft)]">
        Age and gender help us route you to the right specialist — for
        example, a child's fever is triaged differently from an adult's.
        Your city is optional and only used to add local weather context
        to trend reports doctors/admins can see — never shown as a public
        location.
      </p>

      <Card className="mt-8 space-y-5">
        <Input
          label="Age"
          type="number"
          min={0}
          max={120}
          placeholder="e.g. 29"
          value={age}
          onChange={(e) => onChange({ age: e.target.value, gender, city })}
        />

        <div>
          <span className="mb-1.5 block text-sm font-medium text-[var(--color-ink-soft)]">
            Gender
          </span>
          <div className="flex gap-2">
            {GENDERS.map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => onChange({ age, gender: g.toLowerCase(), city })}
                className={`flex-1 rounded-xl border py-2.5 text-sm capitalize transition-colors ${
                  gender === g.toLowerCase()
                    ? "border-[var(--color-primary)] bg-[var(--color-primary)] text-white"
                    : "border-[var(--color-border)] bg-white hover:border-[var(--color-primary)]"
                }`}
              >
                {g}
              </button>
            ))}
          </div>
        </div>

        <Input
          label="City (optional)"
          placeholder="e.g. Karachi"
          value={city}
          onChange={(e) => onChange({ age, gender, city: e.target.value })}
        />
      </Card>

      <div className="mt-6 flex gap-3">
        <Button variant="outline" onClick={onBack}>Back</Button>
        <Button className="flex-1" disabled={!age || !gender} onClick={onContinue}>
          Continue
        </Button>
      </div>
    </motion.div>
  );
}
