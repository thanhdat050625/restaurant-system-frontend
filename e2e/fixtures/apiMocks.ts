import { Page, Route } from '@playwright/test';

export type TestRole = 'USER' | 'STAFF' | 'KITCHEN' | 'ADMIN';

export interface MockUser {
  id: string;
  email: string;
  fullName: string;
  phone: string;
  role: TestRole;
  branchId: string | null;
  isActive: boolean;
}

export const MOCK_USERS: Record<TestRole, MockUser> = {
  USER: {
    id: 'user-e2e-1',
    email: 'khach@foodhub.vn',
    fullName: 'Nguyễn Thành Đạt',
    phone: '0901234567',
    role: 'USER',
    branchId: null,
    isActive: true,
  },
  STAFF: {
    id: 'staff-e2e-1',
    email: 'nhanvien@foodhub.vn',
    fullName: 'Trần Lễ Tân',
    phone: '0902345678',
    role: 'STAFF',
    branchId: 'branch-e2e-1',
    isActive: true,
  },
  KITCHEN: {
    id: 'kitchen-e2e-1',
    email: 'bep@foodhub.vn',
    fullName: 'Lê Đầu Bếp',
    phone: '0903456789',
    role: 'KITCHEN',
    branchId: 'branch-e2e-1',
    isActive: true,
  },
  ADMIN: {
    id: 'admin-e2e-1',
    email: 'admin@foodhub.vn',
    fullName: 'Quản Trị Chuỗi',
    phone: '0904567890',
    role: 'ADMIN',
    branchId: null,
    isActive: true,
  },
};

export const MOCK_BRANCHES = [
  {
    id: 'branch-e2e-1',
    name: 'FoodHub Thủ Đức',
    streetAddress: '01 Võ Văn Ngân, TP. Thủ Đức',
    address: '01 Võ Văn Ngân, TP. Thủ Đức, TP.HCM',
    phone: '02838961234',
    status: 'ACTIVE',
    openingTime: '08:00',
    closingTime: '22:00',
    slotDurationMinutes: 90,
    isOpenNow: true,
    todayHours: '08:00 - 22:00',
    latitude: 10.8507,
    longitude: 106.7719,
  },
  {
    id: 'branch-e2e-2',
    name: 'FoodHub Quận 1',
    streetAddress: '68 Nguyễn Huệ, Quận 1',
    address: '68 Nguyễn Huệ, Quận 1, TP.HCM',
    phone: '02838219999',
    status: 'ACTIVE',
    openingTime: '09:00',
    closingTime: '23:00',
    slotDurationMinutes: 90,
    isOpenNow: true,
    todayHours: '09:00 - 23:00',
    latitude: 10.7743,
    longitude: 106.7035,
  },
];

export const MOCK_CATEGORIES = [
  { id: 'cat-1', name: 'Món Chính', description: 'Món ăn đặc trưng', isActive: true },
  { id: 'cat-2', name: 'Lẩu', description: 'Lẩu hải sản và bò', isActive: true },
];

export const MOCK_MENU_ITEMS = [
  {
    id: 'item-1',
    name: 'Bò Lúc Lắc Khoai Tây',
    description: 'Thịt bò Úc xào lửa lớn kèm khoai tây chiên giòn',
    price: 185000,
    categoryId: 'cat-1',
    category: MOCK_CATEGORIES[0],
    imageUrl: null,
    isActive: true,
    isFeatured: true,
  },
  {
    id: 'item-2',
    name: 'Lẩu Thái Hải Sản',
    description: 'Nước dùng tomyum chua cay cùng tôm mực tươi',
    price: 360000,
    categoryId: 'cat-2',
    category: MOCK_CATEGORIES[1],
    imageUrl: null,
    isActive: true,
    isFeatured: true,
  },
];

const MOCK_TABLES = [
  {
    id: 'table-1',
    branchId: 'branch-e2e-1',
    tableNumber: 'B101',
    floor: 1,
    status: 'AVAILABLE',
    isActive: true,
    isReserved: false,
    lockStatus: { isLocked: false, lockedByMe: false, expiresIn: null },
    tableType: { id: 'tt-1', name: 'Bàn 4 chỗ', capacity: 4 },
  },
  {
    id: 'table-2',
    branchId: 'branch-e2e-1',
    tableNumber: 'B102',
    floor: 1,
    status: 'AVAILABLE',
    isActive: true,
    isReserved: false,
    lockStatus: { isLocked: false, lockedByMe: false, expiresIn: null },
    tableType: { id: 'tt-2', name: 'Bàn 6 chỗ', capacity: 6 },
  },
];

const fulfillJson = (route: Route, body: unknown, status = 200) =>
  route.fulfill({
    status,
    contentType: 'application/json',
    body: JSON.stringify(body),
  });

export interface ApiMockOptions {
  initialRole?: TestRole | null;
  loginFailureMessage?: string;
}

export async function setupApiMocks(page: Page, options: ApiMockOptions = {}) {
  let activeRole: TestRole | null = options.initialRole ?? null;
  const todayIso = new Date().toISOString().split('T')[0];

  const staffReservations: Array<Record<string, unknown>> = [
    {
      id: 'res-checkin-1',
      reservationCode: 'RES-CHECKIN-01',
      branchId: 'branch-e2e-1',
      customerName: 'Phạm Hoàng Nam',
      customerPhone: '0905111222',
      guestCount: 4,
      reservationDate: `${todayIso}T00:00:00.000Z`,
      reservationTime: '18:00',
      slotDurationMinutes: 90,
      status: 'CONFIRMED',
      branch: MOCK_BRANCHES[0],
      table: { id: 'table-1', tableNumber: 'B101', floor: 1 },
      reservationTables: [
        {
          id: 'rt-1',
          tableId: 'table-1',
          table: {
            id: 'table-1',
            tableNumber: 'B101',
            floor: 1,
            tableType: { id: 'tt-1', name: 'Bàn 4 chỗ', capacity: 4 },
          },
        },
      ],
      orders: [],
      payments: [],
      createdAt: `${todayIso}T09:00:00.000Z`,
      updatedAt: `${todayIso}T09:00:00.000Z`,
    },
    {
      id: 'res-settle-1',
      reservationCode: 'RES-SETTLE-01',
      branchId: 'branch-e2e-1',
      customerName: 'Võ Thị Lan',
      customerPhone: '0905333444',
      guestCount: 4,
      reservationDate: `${todayIso}T00:00:00.000Z`,
      reservationTime: '18:30',
      slotDurationMinutes: 90,
      status: 'SEATED',
      branch: MOCK_BRANCHES[0],
      table: { id: 'table-2', tableNumber: 'B102', floor: 1 },
      reservationTables: [
        {
          id: 'rt-2',
          tableId: 'table-2',
          table: {
            id: 'table-2',
            tableNumber: 'B102',
            floor: 1,
            tableType: { id: 'tt-2', name: 'Bàn 6 chỗ', capacity: 6 },
          },
        },
      ],
      orders: [
        {
          id: 'ord-1',
          menuItemId: 'item-2',
          quantity: 1,
          unitPrice: 360000,
          menuItem: { id: 'item-2', name: 'Lẩu Thái Hải Sản', imageUrl: null },
        },
      ],
      payments: [
        {
          id: 'pay-dep-1',
          transactionCode: 'DEP-E2E-01',
          provider: 'SEPAY',
          purpose: 'RESERVATION_DEPOSIT',
          status: 'SUCCESS',
          amount: 100000,
          expiresAt: `${todayIso}T19:00:00.000Z`,
          createdAt: `${todayIso}T09:30:00.000Z`,
        },
      ],
      createdAt: `${todayIso}T09:30:00.000Z`,
      updatedAt: `${todayIso}T10:00:00.000Z`,
    },
  ];

  let settlementDone = false;
  let dineInInvoice: Record<string, unknown> | null = null;
  const createdPickupOrders = new Map<string, Record<string, unknown>>();

  await page.route('**/*', async (route) => {
    const req = route.request();
    const urlStr = req.url();
    const method = req.method();

    // Chỉ chặn lời gọi XHR/Fetch/Socket hoặc API tới backend; giữ nguyên tài nguyên Vite nội bộ
    if (urlStr.includes('/socket.io/')) {
      return route.abort();
    }

    const resourceType = req.resourceType();
    if (!['xhr', 'fetch'].includes(resourceType)) {
      return route.continue();
    }

    let pathname = '';
    try {
      pathname = new URL(urlStr).pathname;
    } catch {
      return route.continue();
    }

    // Chuẩn hóa bỏ prefix /api nếu có
    const path = pathname.startsWith('/api/') ? pathname.slice(4) : pathname;

    if (path === '/users/me' && method === 'GET') {
      if (!activeRole) {
        return fulfillJson(route, { success: false, message: 'Unauthorized' }, 401);
      }
      return fulfillJson(route, {
        success: true,
        message: 'OK',
        data: MOCK_USERS[activeRole],
      });
    }

    if (path === '/auth/login' && method === 'POST') {
      if (options.loginFailureMessage) {
        return fulfillJson(
          route,
          { success: false, message: options.loginFailureMessage },
          401,
        );
      }
      const payload = req.postDataJSON() as { email?: string } | null;
      const email = (payload?.email || '').toLowerCase();
      if (email.includes('admin')) activeRole = 'ADMIN';
      else if (email.includes('staff') || email.includes('nhanvien')) activeRole = 'STAFF';
      else if (email.includes('kitchen') || email.includes('bep')) activeRole = 'KITCHEN';
      else activeRole = 'USER';

      return fulfillJson(route, {
        success: true,
        message: 'Đăng nhập thành công',
        data: { user: MOCK_USERS[activeRole] },
      });
    }

    if (path === '/auth/logout' && method === 'POST') {
      activeRole = null;
      return fulfillJson(route, { success: true, message: 'OK', data: null });
    }

    if (path === '/restaurants/branches' && method === 'GET') {
      return fulfillJson(route, { success: true, data: MOCK_BRANCHES });
    }

    if (path === '/restaurants/branches/locations/provinces' && method === 'GET') {
      return fulfillJson(route, {
        success: true,
        data: [{ code: '79', name: 'Thành phố Hồ Chí Minh' }],
      });
    }

    if (path.startsWith('/restaurants/branches/locations/provinces/') && method === 'GET') {
      return fulfillJson(route, { success: true, data: [] });
    }

    if (path === '/menu-categories' && method === 'GET') {
      return fulfillJson(route, { success: true, data: MOCK_CATEGORIES });
    }

    if (path === '/menu-items' && method === 'GET') {
      return fulfillJson(route, { success: true, data: MOCK_MENU_ITEMS });
    }

    if (/^\/branches\/[^/]+\/menu\/public$/.test(path) && method === 'GET') {
      return fulfillJson(route, {
        success: true,
        data: {
          branch: MOCK_BRANCHES[0],
          items: MOCK_MENU_ITEMS.map((m, idx) => ({
            id: `bmi-${idx + 1}`,
            branchId: 'branch-e2e-1',
            menuItemId: m.id,
            priceOverride: null,
            isAvailable: true,
            isActive: true,
            menuItem: m,
          })),
          meta: { page: 1, limit: 100, total: MOCK_MENU_ITEMS.length, totalPages: 1 },
        },
      });
    }

    if (path === '/reviews/branch-summaries' && method === 'GET') {
      return fulfillJson(route, {
        success: true,
        data: {
          'branch-e2e-1': { averageOverall: 4.8, totalReviews: 24 },
          'branch-e2e-2': { averageOverall: 4.6, totalReviews: 18 },
        },
      });
    }

    if (path === '/reservations/available-slots' && method === 'GET') {
      return fulfillJson(route, {
        success: true,
        data: {
          openTime: '08:00',
          closeTime: '22:00',
          slots: [
            { time: '11:30', isAvailable: true, remainingTables: 4 },
            { time: '18:00', isAvailable: true, remainingTables: 6 },
            { time: '19:30', isAvailable: true, remainingTables: 3 },
          ],
        },
      });
    }

    if (path === '/tables/search-available' && method === 'GET') {
      return fulfillJson(route, { success: true, data: MOCK_TABLES });
    }

    if (path === '/tables' && method === 'GET') {
      return fulfillJson(route, { success: true, data: MOCK_TABLES });
    }

    if (path === '/table-types' && method === 'GET') {
      return fulfillJson(route, {
        success: true,
        data: [
          { id: 'tt-1', name: 'Bàn 4 chỗ', capacity: 4 },
          { id: 'tt-2', name: 'Bàn 6 chỗ', capacity: 6 },
        ],
      });
    }

    if (path === '/reservations' && method === 'POST') {
      const body = req.postDataJSON() as Record<string, unknown>;
      return fulfillJson(
        route,
        {
          success: true,
          message: 'Đặt bàn thành công',
          data: {
            id: 'res-e2e-new',
            reservationCode: 'RES-20261213-E2E1',
            status: 'CONFIRMED',
            branchId: body.branchId,
            branch: MOCK_BRANCHES[0],
            reservationDate: body.reservationDate,
            reservationTime: body.reservationTime,
            guestCount: body.guestCount,
            customerName: body.customerName,
            customerPhone: body.customerPhone,
            customerEmail: body.customerEmail,
            reservationTables: [],
            orders: [],
          },
        },
        201,
      );
    }

    if (path === '/reservations' && method === 'GET') {
      return fulfillJson(route, {
        success: true,
        data: {
          items: staffReservations,
          meta: {
            page: 1,
            limit: 100,
            totalItems: staffReservations.length,
            totalPages: 1,
            hasNextPage: false,
            hasPrevPage: false,
          },
        },
      });
    }

    const reservationStatusMatch = path.match(/^\/reservations\/([^/]+)\/status$/);
    if (reservationStatusMatch && method === 'PATCH') {
      const targetId = reservationStatusMatch[1];
      const payload = req.postDataJSON() as { status?: string } | null;
      const target = staffReservations.find((r) => r.id === targetId);
      if (target && payload?.status) {
        target.status = payload.status;
      }
      return fulfillJson(route, {
        success: true,
        message: 'Cập nhật trạng thái thành công',
        data: target ?? null,
      });
    }

    const reservationBillMatch = path.match(/^\/reservations\/([^/]+)\/bill$/);
    if (reservationBillMatch && method === 'GET') {
      const targetId = reservationBillMatch[1];
      const target = staffReservations.find((r) => r.id === targetId) ?? staffReservations[1];
      return fulfillJson(route, {
        success: true,
        data: {
          reservationId: target.id,
          reservationCode: target.reservationCode,
          status: target.status,
          reservationDate: target.reservationDate,
          reservationTime: target.reservationTime,
          slotDurationMinutes: 90,
          customerName: target.customerName,
          customerPhone: target.customerPhone,
          branch: MOCK_BRANCHES[0],
          table: target.table,
          items: [
            {
              id: 'bill-item-1',
              menuItemId: 'item-2',
              name: 'Lẩu Thái Hải Sản',
              quantity: 1,
              unitPrice: 360000,
              subtotal: 360000,
            },
          ],
          totalFoodAmount: 360000,
          depositAmount: 100000,
          settlementAmount: settlementDone ? 260000 : 0,
          remainingAmount: settlementDone ? 0 : 260000,
          isSettled: settlementDone,
          payments: target.payments,
        },
      });
    }

    const reservationSettleMatch = path.match(/^\/reservations\/([^/]+)\/settle$/);
    if (reservationSettleMatch && method === 'POST') {
      settlementDone = true;
      const targetId = reservationSettleMatch[1];
      const target = staffReservations.find((r) => r.id === targetId);
      if (target) {
        target.status = 'COMPLETED';
      }
      return fulfillJson(route, {
        success: true,
        message: 'Quyết toán thành công',
        data: {
          reservationId: targetId,
          isSettled: true,
          settlementAmount: 260000,
          remainingAmount: 0,
        },
      });
    }

    const dineInSessionMatch = path.match(/^\/dine-in\/tables\/([^/]+)\/session$/);
    if (dineInSessionMatch && method === 'GET') {
      return fulfillJson(route, {
        success: true,
        data: {
          table: {
            id: 'table-1',
            tableNumber: 'B101',
            floor: 1,
            status: dineInInvoice ? 'OCCUPIED' : 'AVAILABLE',
            capacity: 4,
            branch: MOCK_BRANCHES[0],
          },
          activeInvoice: dineInInvoice,
          menu: MOCK_MENU_ITEMS.map((m) => ({
            id: m.id,
            name: m.name,
            description: m.description,
            price: m.price,
            imageUrl: null,
            isFeatured: m.isFeatured,
            preparationTime: 15,
            category: m.category,
          })),
        },
      });
    }

    const dineInOrdersMatch = path.match(/^\/dine-in\/tables\/([^/]+)\/orders$/);
    if (dineInOrdersMatch && method === 'POST') {
      const body = req.postDataJSON() as {
        items: Array<{ menuItemId: string; quantity: number; note?: string }>;
        customerName?: string;
        note?: string;
      };
      const orderItems = body.items.map((entry, idx) => {
        const menuItem = MOCK_MENU_ITEMS.find((m) => m.id === entry.menuItemId) ?? MOCK_MENU_ITEMS[0];
        return {
          id: `di-item-${idx + 1}`,
          batchId: 'di-batch-1',
          menuItemId: menuItem.id,
          quantity: entry.quantity,
          unitPrice: menuItem.price,
          subtotal: menuItem.price * entry.quantity,
          note: entry.note ?? null,
          status: 'QUEUED',
          createdAt: `${todayIso}T12:00:00.000Z`,
          updatedAt: `${todayIso}T12:00:00.000Z`,
          menuItem: { id: menuItem.id, name: menuItem.name },
        };
      });
      const totalAmount = orderItems.reduce((sum, item) => sum + item.subtotal, 0);
      const batch = {
        id: 'di-batch-1',
        batchNumber: 1,
        invoiceId: 'inv-qr-1',
        branchId: 'branch-e2e-1',
        tableId: 'table-1',
        orderedByRole: 'USER',
        note: body.note ?? null,
        createdAt: `${todayIso}T12:00:00.000Z`,
        updatedAt: `${todayIso}T12:00:00.000Z`,
        items: orderItems,
      };
      dineInInvoice = {
        id: 'inv-qr-1',
        invoiceCode: 'INV-QR-01',
        branchId: 'branch-e2e-1',
        tableId: 'table-1',
        customerName: body.customerName || 'Khách tại bàn',
        guestCount: 2,
        subtotal: totalAmount,
        discountAmount: 0,
        finalAmount: totalAmount,
        status: 'OPEN',
        openedAt: `${todayIso}T12:00:00.000Z`,
        createdAt: `${todayIso}T12:00:00.000Z`,
        updatedAt: `${todayIso}T12:00:00.000Z`,
        batches: [batch],
      };
      return fulfillJson(route, {
        success: true,
        data: { batch, updatedInvoice: dineInInvoice },
      }, 201);
    }

    const dineInRequestPayMatch = path.match(/^\/dine-in\/tables\/([^/]+)\/request-payment$/);
    if (dineInRequestPayMatch && method === 'POST') {
      if (dineInInvoice) {
        dineInInvoice = { ...dineInInvoice, status: 'PAYMENT_PENDING' };
      }
      return fulfillJson(route, { success: true, data: dineInInvoice });
    }

    if (path === '/pickup-orders' && method === 'POST') {
      const body = req.postDataJSON() as {
        branchId: string;
        pickupDate: string;
        pickupTime: string;
        customerName: string;
        customerPhone: string;
        specialNotes?: string;
        items: Array<{ menuItemId: string; quantity: number; note?: string }>;
      };
      const items = body.items.map((entry, idx) => {
        const menuItem = MOCK_MENU_ITEMS.find((m) => m.id === entry.menuItemId) ?? MOCK_MENU_ITEMS[0];
        return {
          id: `po-item-${idx + 1}`,
          orderId: 'po-e2e-1',
          menuItemId: menuItem.id,
          quantity: entry.quantity,
          unitPrice: menuItem.price,
          subtotal: menuItem.price * entry.quantity,
          note: entry.note ?? null,
          menuItem,
        };
      });
      const totalAmount = items.reduce((sum, item) => sum + item.subtotal, 0);
      const created = {
        id: 'po-e2e-1',
        orderCode: 'PK-2026-E2E1',
        branchId: body.branchId,
        userId: MOCK_USERS.USER.id,
        customerName: body.customerName,
        customerPhone: body.customerPhone,
        pickupDate: body.pickupDate,
        pickupTime: body.pickupTime,
        totalAmount,
        specialNotes: body.specialNotes ?? null,
        status: 'PENDING',
        branch: MOCK_BRANCHES[0],
        items,
        createdAt: `${todayIso}T12:00:00.000Z`,
        updatedAt: `${todayIso}T12:00:00.000Z`,
      };
      createdPickupOrders.set(created.id, created);
      return fulfillJson(route, { success: true, data: created }, 201);
    }

    const pickupDetailMatch = path.match(/^\/pickup-orders\/([^/]+)$/);
    if (pickupDetailMatch && method === 'GET') {
      const order = createdPickupOrders.get(pickupDetailMatch[1]);
      if (order) {
        return fulfillJson(route, { success: true, data: order });
      }
      return fulfillJson(route, { success: false, message: 'Not found' }, 404);
    }

    if (path === '/kitchen/queue' && method === 'GET') {
      return fulfillJson(route, {
        success: true,
        data: {
          branchId: 'branch-e2e-1',
          summary: { queuedCount: 2, preparingCount: 1, readyCount: 1, totalActive: 4 },
          dineInBatches: [
            {
              id: 'batch-e2e-1',
              batchNumber: 1,
              createdAt: '2026-12-13T12:00:00.000Z',
              table: { id: 'table-1', tableNumber: 'B101', floor: 1 },
              invoice: { id: 'inv-1', invoiceCode: 'INV-E2E-01', customerName: 'Khách B101' },
              items: [
                {
                  id: 'oi-1',
                  quantity: 2,
                  status: 'QUEUED',
                  note: null,
                  menuItem: { id: 'item-1', name: 'Bò Lúc Lắc Khoai Tây', imageUrl: null, preparationTime: 15 },
                },
              ],
            },
          ],
          pickupOrders: [],
        },
      });
    }

    if (path === '/statistics/revenue' && method === 'GET') {
      return fulfillJson(route, {
        success: true,
        data: {
          range: { fromDate: '2026-12-01', toDate: '2026-12-13', groupBy: 'day', branchId: null },
          summary: {
            totalRevenue: 15800000,
            dineInRevenue: 11200000,
            pickupRevenue: 3100000,
            depositRevenue: 1500000,
            totalOrders: 42,
            averageOrderValue: 376190,
            previousPeriodRevenue: 12000000,
            growthPercent: 31.7,
          },
          timeline: [
            {
              period: '2026-12-12',
              label: '12/12',
              totalRevenue: 4500000,
              dineInRevenue: 3500000,
              pickupRevenue: 1000000,
              depositRevenue: 0,
              orderCount: 12,
            },
          ],
          byBranch: [
            { branchId: 'branch-e2e-1', branchName: 'FoodHub Thủ Đức', revenue: 15800000, orderCount: 42, sharePercent: 100 },
          ],
          byPaymentMethod: [
            { method: 'SEPAY', amount: 8500000, count: 20, sharePercent: 53.8 },
            { method: 'MOMO', amount: 4300000, count: 12, sharePercent: 27.2 },
            { method: 'CASH', amount: 3000000, count: 10, sharePercent: 19.0 },
          ],
          topItems: [
            { menuItemId: 'item-1', name: 'Bò Lúc Lắc Khoai Tây', imageUrl: null, categoryName: 'Món Chính', totalQuantity: 28, totalRevenue: 5180000 },
          ],
        },
      });
    }

    if (path.startsWith('/notifications')) {
      if (path === '/notifications/unread-count') {
        return fulfillJson(route, { success: true, data: { count: 0 } });
      }
      if (path === '/notifications/preferences') {
        return fulfillJson(route, { success: true, data: { inApp: {}, email: {} } });
      }
      return fulfillJson(route, { success: true, data: [] });
    }

    // Các request API khác trong chế độ mock trả rỗng hợp lệ để tránh gãy trang
    return fulfillJson(route, { success: true, data: [] });
  });
}
