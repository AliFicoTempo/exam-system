import type { InputHTMLAttributes, TextareaHTMLAttributes, SelectHTMLAttributes } from "react";

type FieldProps = { label: string; error?: string; hint?: string };
export function Input({ label, error, hint, id, className = "", ...props }: InputHTMLAttributes<HTMLInputElement> & FieldProps) {
  const fieldId = id ?? props.name;
  return <div>
    <label className="field-label" htmlFor={fieldId}>{label}</label>
    <input {...props} id={fieldId} aria-invalid={Boolean(error)} aria-describedby={error ? `${fieldId}-error` : hint ? `${fieldId}-hint` : undefined} className={`field-control ${className}`} />
    {hint && !error && <small id={`${fieldId}-hint`} className="muted">{hint}</small>}
    {error && <small id={`${fieldId}-error`} className="text-red-700">{error}</small>}
  </div>;
}
export function Textarea({ label, error, hint, id, className = "", ...props }: TextareaHTMLAttributes<HTMLTextAreaElement> & FieldProps) {
  const fieldId = id ?? props.name;
  return <div>
    <label className="field-label" htmlFor={fieldId}>{label}</label>
    <textarea {...props} id={fieldId} aria-invalid={Boolean(error)} aria-describedby={error ? `${fieldId}-error` : hint ? `${fieldId}-hint` : undefined} className={`field-control ${className}`} />
    {hint && !error && <small id={`${fieldId}-hint`} className="muted">{hint}</small>}
    {error && <small id={`${fieldId}-error`} className="text-red-700">{error}</small>}
  </div>;
}
export function Select({ label, id, className = "", children, ...props }: SelectHTMLAttributes<HTMLSelectElement> & { label: string }) {
  const fieldId = id ?? props.name;
  return <div><label className="field-label" htmlFor={fieldId}>{label}</label><select {...props} id={fieldId} className={`field-control ${className}`}>{children}</select></div>;
}
