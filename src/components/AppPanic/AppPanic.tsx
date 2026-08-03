import {
    CssBaseline,
    Button,
    Paper,
    Typography,
} from '@mui/material';
import { RestartAlt } from '@mui/icons-material';

import { FullSizeCentered } from '@/components/styled';
import { FallbackProps } from 'react-error-boundary';

export const AppPanic: React.FC<FallbackProps> = ({ error }) => {
  return (
    <>
      <CssBaseline />
      <Paper sx={{ height: '100%' }}>
        <FullSizeCentered>
          <Typography variant='h5' component='h3'>
            :( ceva nu a mers
          </Typography>
          <Typography variant='body2' sx={{ width: '70%', mt: 1, textAlign: 'center'}}>
            {error?.toString()}
          </Typography>
          <Button startIcon={<RestartAlt />} sx={{ mt: 5 }} variant='outlined' onClick={() => window.location.reload()}>
            Reseteaza
          </Button>
        </FullSizeCentered>
      </Paper>
    </>
  );
}
