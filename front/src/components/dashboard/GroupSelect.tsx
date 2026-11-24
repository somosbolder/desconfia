import { Box, FormControl, InputLabel, MenuItem, Select } from "@mui/material";
import type { GroupOption } from "@/lib/dashboard/types";

interface GroupSelectProps {
  value: string;
  onChange: (next: string) => void;
  /** The `groups` of the metrics response. */
  options: GroupOption[];
}

/**
 * Group filter. Rewritten from the Guardião's TurmaSelect: the options come
 * from the `groups` of the metrics response instead of a second request
 * for the campaign links. An empty value means the whole institution.
 */
export function GroupSelect({ value, onChange, options }: GroupSelectProps) {
  const known = options.some((option) => option.groupSlug === value);

  return (
    <Box sx={{ minWidth: 220, maxWidth: 320 }}>
      <FormControl fullWidth size="small">
        <InputLabel id="group-filter-label" shrink>
          Grupo
        </InputLabel>
        <Select
          labelId="group-filter-label"
          label="Grupo"
          displayEmpty
          value={value}
          onChange={(e) => onChange(e.target.value)}
        >
          <MenuItem value="">Toda a instituição</MenuItem>
          {options.map((option) => (
            <MenuItem key={option.groupSlug} value={option.groupSlug}>
              {option.insufficient
                ? `${option.groupSlug} (amostra insuficiente)`
                : option.groupSlug}
            </MenuItem>
          ))}
          {value && !known ? <MenuItem value={value}>{value}</MenuItem> : null}
        </Select>
      </FormControl>
    </Box>
  );
}
