import { Label } from "@/components/ui/label";

type TextAreaFieldProps = Omit<React.ComponentProps<"textarea">, "id"> & { name: string; label: string };

export function TextAreaField({ name, label, ...props }: TextAreaFieldProps) {
  return (
    <div className="grid gap-1.5">
      <Label htmlFor={name}>{label}</Label>
      <textarea
        id={name}
        name={name}
        rows={3}
        className="w-full rounded-lg border border-input bg-card px-2.5 py-2 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
        {...props}
      />
    </div>
  );
}
