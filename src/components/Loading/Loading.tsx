import CircularProgress from '@mui/material/CircularProgress';

import { FullSizeCentered } from '@/components/styled';

export function Loading() {
  return (
    <FullSizeCentered>
      <CircularProgress />
    </FullSizeCentered>
  );
}
