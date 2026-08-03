import io from 'socket.io-client';

import { ItemState, Order } from './types';

export let socket = io('ESPAC_URL', {
  path: '/upaws',
  transports: ['websocket'],
  autoConnect: false,
});

if (import.meta.env.DEV) {
  import('@/development/mock')
    .then(
      ({ createMockSocket }) => socket = createMockSocket() as unknown as SocketIOClient.Socket
    )
    .catch(console.error);
}

export function joinOrder(order: Order) {
  socket.emit('joinOrder', order.external_id);
}

export function deleteItem(order: Order, item: ItemState) {
  if (item.picker_state == 'new') {
    socket.emit('hardDeleteOrderNewItem', {
      orderId: order.external_id,
      salesOrderId: order.external_id,
      productId: item.product_id,
    });
  } else {
    socket.emit('hardDeleteOrderReplacedItem', {
      orderId: order.external_id,
      salesOrderId: order.external_id,
      orderItemId: parseInt(item.order_item_id),
    });
  }
}

export function foundItem(order: Order, item: ItemState, ean: string, quantity: string) {
  if (item.replaced_by)
    deleteItem(order, item);

  socket.emit('updateItemPickerState', {
    orderId: order.external_id,
    orderSalesId: order.external_id,
    orderItemId: parseInt(item.order_item_id),
    pickerState: 'found',
    barcodeScannedByUser: ean,
    quantity,
    orderAction: { itemFound: `the item of id ${item.order_item_id} marked as found` },
  });
}

export function unfoundItem(order: Order, item: ItemState) {
  const isNew = item.picker_state == 'new';
  if (isNew || item.replaced_by)
    deleteItem(order, item);
  
  if (!isNew) {
    socket.emit('updateItemPickerState', {
      orderId: order.external_id,
      orderSalesId: order.external_id,
      orderItemId: parseInt(item.order_item_id),
      pickerState: 'unfound',
      itemStateReason: 'OutOfStock',
      orderAction: { itemUnfound: `the item of id ${item.order_item_id} marked as unfound` },
    });
  }
}

