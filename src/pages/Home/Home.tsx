import { BottomNavigation, BottomNavigationAction, Box, Paper } from '@mui/material';
import { ShoppingCart, Group, MoreHoriz } from '@mui/icons-material';
import { useState } from 'react';

import { Options } from './Options';
import { Requests } from './Requests';
import { Orders } from './Orders';

export function Home() {
  const [value, setValue] = useState('orders');

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <Box sx={{ height: '100%', overflow: 'scroll' }}>
        {value == 'orders' && <Orders />}
        {value == 'requests' && <Requests />}
        {value == 'options' && <Options />}
      </Box>
      <Paper
        sx={{
          p: 1, pb: 2,
          borderBottomLeftRadius: 0, borderBottomRightRadius: 0,
        }}
        elevation={3}
      >
        <BottomNavigation
          sx={{ backgroundColor: 'rgba(0,0,0,0)' }}
          showLabels
          value={value}
          onChange={(_, newValue) => {
            setValue(newValue);
          }}
        >
          <BottomNavigationAction value='orders' label='Comenzi' icon={<ShoppingCart />} />
          <BottomNavigationAction value='requests' label='Cereri' icon={<Group />} />
          <BottomNavigationAction value='options' label='Optiuni' icon={<MoreHoriz />} />
        </BottomNavigation>
      </Paper>
    </Box>
  );
}
