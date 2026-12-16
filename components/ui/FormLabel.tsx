interface Props {
  htmlFor: string;
  label: string;
  required?: boolean;
}

export default function FormLabel({
  htmlFor,
  label,
  required,
}: Props) {
  return (
    <label
      htmlFor={htmlFor}
      className="mb-2 block text-sm font-medium text-slate-300"
    >
      {label}

      {required && (
        <span className="ml-1 text-red-500">*</span>
      )}
    </label>
  );
}