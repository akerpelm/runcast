type Props = { checked: boolean; onChange: (value: boolean) => void; labelledBy: string };

/** On/off setting that applies at once. */
export function Switch({ checked, onChange, labelledBy }: Props) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-labelledby={labelledBy} onClick={() => onChange(!checked)} className="press flex min-h-11 shrink-0 items-center">
      <span className={`flex h-8 w-14 items-center rounded-full ${checked ? "bg-foreground" : "bg-input"}`}>
        <span className={`h-6 w-6 rounded-full bg-card shadow transition-transform motion-reduce:transition-none ${checked ? "translate-x-7" : "translate-x-1"}`} />
      </span>
    </button>
  );
}
