import type { databases } from "../../../../lib/api-databases";
import type { FieldOption, RowFields } from "../../../../lib/types";
import { createOptimisticSession } from "../../../database/store/optimistic-session";

interface RowFieldsInput {
  pageId: number;
  calls: Pick<typeof databases, "rowFields" | "setValue" | "updateField">;
  onChange: (fields: RowFields | null) => void;
  onError: (error: unknown) => void;
  onSaved: () => void;
}

interface Shown {
  row: RowFields | null;
}

type Change = (row: RowFields) => RowFields;

const inRow = (change: Change) => ({ row }: Shown): Shown => ({ row: row && change(row) });

function withValue(fieldId: number, value: string | null): Change {
  return (row) => {
    const { [fieldId]: _before, ...values } = row.values;
    return { ...row, values: value === null ? values : { ...values, [fieldId]: value } };
  };
}

function withOptions(fieldId: number, options: FieldOption[]): Change {
  return (row) => ({ ...row, fields: row.fields.map((field) => (field.id === fieldId ? { ...field, options } : field)) });
}

export function createRowFields({ pageId, calls, onChange, onError, onSaved }: RowFieldsInput) {
  const session = createOptimisticSession<Shown>({
    read: async () => ({ row: await calls.rowFields(pageId) }),
    onChange: ({ row }) => onChange(row),
    onError,
    onLoadError: () => undefined,
  });

  async function save(change: Change, write: () => Promise<unknown>) {
    await session.run({ patch: inRow(change), write });
    onSaved();
  }

  return {
    load: session.load,
    setValue: (fieldId: number, value: string | null) => void save(withValue(fieldId, value), () => calls.setValue(pageId, fieldId, value)),
    setOptions: (fieldId: number, options: FieldOption[]) => {
      const name = session.shown()?.row?.fields.find((field) => field.id === fieldId)?.name;
      if (name !== undefined) void save(withOptions(fieldId, options), () => calls.updateField(fieldId, name, options));
    },
  };
}
