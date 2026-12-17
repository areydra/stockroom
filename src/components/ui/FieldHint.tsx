export type FieldHintProps = {
  id: string;
  hint?: string;
  error?: string;
};

export function FieldHint({ id, hint, error }: FieldHintProps) {
  return (
    <div className="min-h-3.5">
      {error ? (
        <p
          id={`${id}-error`}
          className="text-caption text-red-500"
        >
          {error}
        </p>
      ) : hint ? (
        <p
          id={`${id}-hint`}
          className="text-caption text-ink-400"
        >
          {hint}
        </p>
      ) : null}
    </div>
  );
}
