import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";

type Props = { name: string; label: string; defaultValue?: string; onChange?: (value: string) => void; children: string[][] };

/** Lista de opções. Os filhos são pares [valor, texto]. */
export function SelectField({ name, label, defaultValue, onChange, children }: Props) {
  return (
    <div className="grid gap-1.5">
      <Label htmlFor={name}>{label}</Label>
      <NativeSelect
        id={name}
        name={name}
        defaultValue={defaultValue}
        onChange={onChange && ((event) => onChange(event.currentTarget.value))}
        className="w-full bg-card [&_select]:h-11 [&_select]:text-base"
      >
        {children.map(([value, text]) => (
          <NativeSelectOption key={value} value={value}>
            {text}
          </NativeSelectOption>
        ))}
      </NativeSelect>
    </div>
  );
}
