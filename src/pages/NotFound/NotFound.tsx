import { Typography, Button } from '@mui/material';
import { ArrowBack } from '@mui/icons-material';
import { useNavigate } from 'react-router';

import { FullSizeCentered } from '@/components/styled';

export function NotFound() {
  const navigate = useNavigate();

  return (
    <FullSizeCentered style={{ flexDirection: 'column' }}>
      <Typography variant='h4'>:( pagina inexistenta</Typography>
      <Typography variant='h6'>Cum ai ajuns aici?</Typography>
      <Button
        sx={{ marginTop: 5 }} variant='contained'
        startIcon={<ArrowBack />}
        onClick={() => navigate(-1)}
      >
        Mergi inapoi
      </Button>
    </FullSizeCentered>
  );
}
