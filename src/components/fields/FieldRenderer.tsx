import React from "react";

import type { FieldValue, ModuleField } from "../../types";
import { BooleanField } from "./BooleanField";
import { ChecklistField } from "./ChecklistField";
import { CounterField } from "./CounterField";
import { DurationField } from "./DurationField";
import { MultiSelectField } from "./MultiSelectField";
import { NumberField } from "./NumberField";
import { PercentageField } from "./PercentageField";
import { PhotoField } from "./PhotoField";
import { RatingField } from "./RatingField";
import { SelectField } from "./SelectField";
import { TextField } from "./TextField";
import { TimeOfDayField } from "./TimeOfDayField";

interface FieldRendererProps {
  field: ModuleField;
  value: FieldValue;
  onChange: (value: FieldValue) => void;
  disabled?: boolean;
}

export function FieldRenderer({ field, value, onChange, disabled }: FieldRendererProps) {
  switch (field.type) {
    case "number":
      return <NumberField field={field} value={typeof value === "number" ? value : undefined} onChange={onChange} disabled={disabled} />;
    case "duration":
      return <DurationField field={field} value={typeof value === "number" ? value : undefined} onChange={onChange} disabled={disabled} />;
    case "boolean":
      return <BooleanField field={field} value={typeof value === "boolean" ? value : undefined} onChange={onChange} disabled={disabled} />;
    case "rating":
      return <RatingField field={field} value={typeof value === "number" ? value : undefined} onChange={onChange} disabled={disabled} />;
    case "text":
      return <TextField field={field} value={typeof value === "string" ? value : undefined} onChange={onChange} disabled={disabled} />;
    case "counter":
      return <CounterField field={field} value={typeof value === "number" ? value : undefined} onChange={onChange} disabled={disabled} />;
    case "checklist":
      return <ChecklistField field={field} value={Array.isArray(value) ? value : undefined} onChange={onChange} disabled={disabled} />;
    case "select":
      return <SelectField field={field} value={typeof value === "string" ? value : undefined} onChange={onChange} disabled={disabled} />;
    case "multi_select":
      return <MultiSelectField field={field} value={Array.isArray(value) ? value : undefined} onChange={onChange} disabled={disabled} />;
    case "time_of_day":
      return <TimeOfDayField field={field} value={typeof value === "string" ? value : undefined} onChange={onChange} disabled={disabled} />;
    case "photo":
      return <PhotoField field={field} value={typeof value === "string" ? value : undefined} onChange={onChange} disabled={disabled} />;
    case "percentage":
      return <PercentageField field={field} value={typeof value === "number" ? value : undefined} onChange={onChange} disabled={disabled} />;
    default:
      return null;
  }
}
