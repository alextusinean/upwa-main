import { Typography, AppBar, Toolbar, IconButton, Stack, Menu, MenuItem, Modal, Box, CircularProgress } from '@mui/material';
import { ArrowBack, MoreVert } from '@mui/icons-material';
import { Link, useNavigate } from 'react-router';
import React from 'react';

import { Order } from '@/types';
import { makeProxiedUrl } from '@/constants';
import { useQueryClient } from '@tanstack/react-query';

export const OrderAppBar: React.FC<{ order?: Order, disableThreeDots?: boolean }> = ({ order, disableThreeDots }) => {
  const [menuAnchorEl, setMenuAnchorEl] = React.useState<null | HTMLElement>(null);
  const [isModalOpen, setIsModalOpen] = React.useState(false);
  const isMenuOpen = Boolean(menuAnchorEl);
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  return (
    <AppBar position='fixed' sx={{ paddingTop: 1 }}>
      <Toolbar>
        <Stack direction='row' sx={{ width: '100%', alignItems: 'center', justifyContent: 'space-between' }}>
          <IconButton onClick={() => navigate(-1)}>
            <ArrowBack />
          </IconButton>
          {!order ? <CircularProgress size={30} color='warning' /> : (
            <Stack direction='row' sx={{ alignItems: 'center' }}>
              <div
                style={{
                  marginRight: 10,
                  backgroundRepeat: 'no-repeat', backgroundPosition: 'center',
                  backgroundImage: `url(${makeProxiedUrl(order.channel.image_path)})`,
                  backgroundSize: 'contain', width: 'auto', height: 30, aspectRatio: '1 / 1'
                }}
              />
              <Typography variant='h6'>
                {order.channel_courier_code || order.order_code}
              </Typography>
            </Stack>
          )}
          <IconButton
            onClick={e => disableThreeDots ? null : setMenuAnchorEl(e.currentTarget)}
            sx={{ visibility: disableThreeDots ? 'hidden' : 'visible' }}
            aria-controls={isMenuOpen ? 'order-menu' : undefined}
            aria-haspopup='true' aria-expanded={isMenuOpen}
            disabled={!order}
          >
            <MoreVert />
          </IconButton>
          <Menu
            id='order-menu' anchorEl={menuAnchorEl}
            open={isMenuOpen} onClose={() => setMenuAnchorEl(null)}
            anchorOrigin={{ vertical: 'top', horizontal: 'left' }}
            transformOrigin={{ vertical: 'top', horizontal: 'left' }}
          >
            <MenuItem
              onClick={() => {
                setMenuAnchorEl(null);
                queryClient.invalidateQueries({ queryKey: ['order', order?.id?.toString()] });
                queryClient.invalidateQueries({ queryKey: ['externalOrderItems', order?.external_id] });
              }}
            >
              Refresh
            </MenuItem>
            <MenuItem
              onClick={() => {
                setMenuAnchorEl(null);
                setIsModalOpen(true);
              }}
            >
              Detalii client
            </MenuItem>
            <MenuItem disabled>Partajeaza comanda</MenuItem>
            <MenuItem disabled>Transfera comanda</MenuItem>
          </Menu>
          <Modal
            open={isModalOpen}
            onClose={() => setIsModalOpen(false)}
            aria-labelledby='modal-order-client-contact-title'
            aria-describedby='modal-order-client-contact-description'
          >
            <Box sx={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', width: '80%', bgcolor: 'background.paper', boxShadow: 24, p: 4 }}>
              <Typography id='modal-order-client-contact-title' variant='h6' component='h2'>
                Detalii client
              </Typography>
              <Typography id='modal-order-client-contact-description' sx={{ marginTop: 2 }}>
                Nume: {order?.customer_name} <br />
                Telefon: <Link to={`tel:${order?.customer_phone_number}`}>{order?.customer_phone_number}</Link>
              </Typography>
            </Box>
          </Modal>
        </Stack>
      </Toolbar>
    </AppBar>
  );
};
