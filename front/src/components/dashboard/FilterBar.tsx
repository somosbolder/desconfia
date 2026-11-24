import {
  Box,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  TextField,
  Typography,
} from "@mui/material";

interface FilterBarProps {
  dateRange: string;
  onDateRangeChange: (value: string) => void;
  customFrom?: string;
  customTo?: string;
  onCustomFromChange?: (value: string) => void;
  onCustomToChange?: (value: string) => void;
  /** Set when the custom range is filled but invalid, like De after Até. */
  customRangeError?: string;
}

/**
 * Period filter, ported from the Guardião. "Todo o período" became
 * "Últimos 90 dias": the back answers a window with both ends, and its
 * default is the last 30 days.
 */
export function FilterBar({
  dateRange,
  onDateRangeChange,
  customFrom,
  customTo,
  onCustomFromChange,
  onCustomToChange,
  customRangeError,
}: FilterBarProps) {
  const showCustomFields =
    dateRange === "custom" && onCustomFromChange && onCustomToChange;

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
      <Box sx={{ display: "flex", gap: 2, flexWrap: "wrap" }}>
        <FormControl sx={{ minWidth: 180 }} size="small">
          <InputLabel id="date-range-filter-label">Período</InputLabel>
          <Select
            labelId="date-range-filter-label"
            value={dateRange}
            label="Período"
            onChange={(e) => onDateRangeChange(e.target.value)}
          >
            <MenuItem value="last-7-days">Últimos 7 dias</MenuItem>
            <MenuItem value="last-30-days">Últimos 30 dias</MenuItem>
            <MenuItem value="last-90-days">Últimos 90 dias</MenuItem>
            {onCustomFromChange && onCustomToChange ? (
              <MenuItem value="custom">Personalizado</MenuItem>
            ) : null}
          </Select>
        </FormControl>
        {showCustomFields ? (
          <>
            <TextField
              type="date"
              size="small"
              label="De"
              value={customFrom ?? ""}
              onChange={(e) => onCustomFromChange?.(e.target.value)}
              slotProps={{ inputLabel: { shrink: true } }}
              error={Boolean(customRangeError)}
            />
            <TextField
              type="date"
              size="small"
              label="Até"
              value={customTo ?? ""}
              onChange={(e) => onCustomToChange?.(e.target.value)}
              slotProps={{ inputLabel: { shrink: true } }}
              error={Boolean(customRangeError)}
            />
          </>
        ) : null}
      </Box>
      {customRangeError ? (
        <Typography variant="caption" sx={{ color: "error.main" }}>
          {customRangeError}
        </Typography>
      ) : null}
    </Box>
  );
}
