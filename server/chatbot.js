import { RESTAURANT_INFO, TIME_SLOTS, formatDateISO, offsetDateISO } from './data/seed.js';

export const CHATBOT_TOOL_DECLARATIONS = [
  {
    name: 'check_table_availability',
    description: 'Kiểm tra danh sách bàn còn trống theo ngày, khung giờ, số khách và khu vực (main, garden, vip, all).',
    parameters: {
      type: 'object',
      properties: {
        date: { type: 'string', description: 'Ngày YYYY-MM-DD' },
        timeSlot: { type: 'string', description: 'Khung giờ như 11:30, 12:30, 17:30, 18:30, 19:30, 20:30, 21:30' },
        guests: { type: 'number', description: 'Số lượng khách' },
        zone: { type: 'string', description: 'all | main | garden | vip' },
      },
      required: ['date', 'timeSlot', 'guests'],
    },
  },
  {
    name: 'search_menu',
    description: 'Tìm kiếm và tư vấn món ăn trong thực đơn theo từ khóa, nhóm món, món đặc trưng hoặc mức giá.',
    parameters: {
      type: 'object',
      properties: {
        query: { type: 'string' },
        category: { type: 'string' },
        signatureOnly: { type: 'boolean' },
        maxPrice: { type: 'number' },
      },
    },
  },
  {
    name: 'create_reservation',
    description: 'Tạo đơn đặt bàn mới có chống trùng bàn và tự động tính tiền cọc giữ bàn + đặt món trước.',
    parameters: {
      type: 'object',
      properties: {
        customerName: { type: 'string' },
        phone: { type: 'string' },
        date: { type: 'string' },
        timeSlot: { type: 'string' },
        guests: { type: 'number' },
        tableCode: { type: 'string' },
        preOrderDishNames: { type: 'array', items: { type: 'string' } },
        note: { type: 'string' },
      },
      required: ['customerName', 'phone', 'date', 'timeSlot', 'guests'],
    },
  },
  {
    name: 'lookup_reservation',
    description: 'Tra cứu thông tin đặt chỗ, trạng thái đặt cọc và món đặt trước bằng mã đặt chỗ (ví dụ MN-2841).',
    parameters: {
      type: 'object',
      properties: {
        code: { type: 'string' },
        phone: { type: 'string' },
      },
      required: ['code'],
    },
  },
  {
    name: 'cancel_reservation',
    description: 'Hủy đơn đặt chỗ theo mã đặt chỗ.',
    parameters: {
      type: 'object',
      properties: {
        code: { type: 'string' },
        phone: { type: 'string' },
      },
      required: ['code'],
    },
  },
  {
    name: 'get_event_packages',
    description: 'Lấy danh sách các gói đặt tiệc / sự kiện và ước tính chi phí.',
    parameters: {
      type: 'object',
      properties: {
        guests: { type: 'number' },
      },
    },
  },
  {
    name: 'get_restaurant_info',
    description: 'Lấy thông tin địa chỉ, giờ mở cửa, chính sách giữ bàn 15 phút và chính sách đặt cọc.',
    parameters: { type: 'object', properties: {} },
  },
];

function formatVnd(amount) {
  return `${new Intl.NumberFormat('vi-VN').format(amount || 0)} ₫`;
}

function normalizeText(str) {
  return String(str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd');
}

export function createToolExecutor(store) {
  return function executeTool(name, args = {}) {
    const state = store.getState();

    switch (name) {
      case 'check_table_availability': {
        const date = args.date || offsetDateISO(0);
        const timeSlot = args.timeSlot || '19:30';
        const guests = Math.max(1, Number(args.guests) || 2);
        const zone = args.zone || 'all';
        const tables = store.getTableAvailability({ date, timeSlot, guests, zone });
        const available = tables.filter((t) => t.status === 'available');
        const booked = tables.filter((t) => t.status === 'booked');

        return {
          ok: true,
          summary: `Tìm thấy ${available.length} bàn trống cho ${guests} khách lúc ${timeSlot} (${date})`,
          data: {
            date,
            timeSlot,
            guests,
            zone,
            availableCount: available.length,
            bookedCount: booked.length,
            availableTables: available.map((t) => ({
              code: t.code,
              name: t.name,
              zoneLabel: t.zoneLabel,
              capacity: t.capacity,
              depositBase: t.depositBase,
              view: t.view,
            })),
          },
        };
      }

      case 'search_menu': {
        const q = normalizeText(args.query || '');
        const category = args.category || '';
        const signatureOnly = Boolean(args.signatureOnly);
        const maxPrice = Number(args.maxPrice) || 0;

        let items = state.menuItems.filter((m) => m.available);
        if (category) {
          items = items.filter((m) => m.category === category);
        }
        if (signatureOnly) {
          items = items.filter((m) => m.signature);
        }
        if (maxPrice > 0) {
          items = items.filter((m) => m.price <= maxPrice);
        }
        if (q) {
          const keywords = q.split(/\s+/).filter((w) => w.length >= 2);
          const matched = items.filter((m) => {
            const hay = normalizeText(`${m.name} ${m.description} ${m.meta} ${(m.tags || []).join(' ')}`);
            return keywords.some((kw) => hay.includes(kw));
          });
          if (matched.length > 0) items = matched;
        }

        const top = items.slice(0, 6).map((m) => ({
          id: m.id,
          name: m.name,
          price: m.price,
          category: m.category,
          signature: m.signature,
          description: m.description,
        }));

        return {
          ok: true,
          summary: `Gợi ý ${top.length} món phù hợp từ thực đơn`,
          data: { count: top.length, items: top },
        };
      }

      case 'create_reservation': {
        const date = args.date || offsetDateISO(0);
        const timeSlot = args.timeSlot || '19:30';
        const guests = Math.max(1, Number(args.guests) || 2);
        let tableCode = args.tableCode;

        // Tự động chọn bàn trống tối ưu nếu khách chưa chỉ định mã bàn
        if (!tableCode) {
          const zone = args.zone || 'all';
          const avail = store
            .getTableAvailability({ date, timeSlot, guests, zone })
            .filter((t) => t.status === 'available')
            .sort((a, b) => a.capacity - b.capacity);
          if (avail.length === 0) {
            return {
              ok: false,
              summary: `Hết bàn trống cho ${guests} khách lúc ${timeSlot} ngày ${date}`,
              error: `Hiện không còn bàn trống phù hợp cho ${guests} khách vào lúc ${timeSlot} ngày ${date}.`,
            };
          }
          tableCode = avail[0].code;
        }

        // Map tên món đặt trước (nếu có) sang menuId
        const preOrderItems = [];
        for (const dishName of args.preOrderDishNames || []) {
          const q = normalizeText(dishName);
          const found = state.menuItems.find(
            (m) => normalizeText(m.name).includes(q) || q.includes(normalizeText(m.name))
          );
          if (found) {
            preOrderItems.push({ menuId: found.id, quantity: 1 });
          }
        }

        try {
          const reservation = store.createReservation({
            customerName: args.customerName,
            phone: args.phone,
            date,
            timeSlot,
            guests,
            tableId: tableCode,
            note: args.note || 'Đặt qua Trợ lý AI Mộc Nhiên Dining',
            preOrderItems,
            markDepositPaid: false,
            source: 'chatbot',
          });
          return {
            ok: true,
            summary: `Đã tạo mã đặt bàn ${reservation.code} tại bàn ${reservation.tableCode} (${reservation.timeSlot})`,
            data: reservation,
          };
        } catch (err) {
          return {
            ok: false,
            summary: `Không thể đặt bàn ${tableCode}: ${err.message}`,
            error: err.message,
          };
        }
      }

      case 'lookup_reservation': {
        const found = store.lookupReservation({ code: args.code, phone: args.phone });
        if (!found) {
          return {
            ok: false,
            summary: `Không tìm thấy mã đặt chỗ ${args.code}`,
            error: `Không tìm thấy đặt chỗ với mã ${args.code}.`,
          };
        }
        return {
          ok: true,
          summary: `Tìm thấy đặt chỗ ${found.code} (${found.customerName} · Bàn ${found.tableCode})`,
          data: found,
        };
      }

      case 'cancel_reservation': {
        const found = store.lookupReservation({ code: args.code, phone: args.phone });
        if (!found) {
          return {
            ok: false,
            summary: `Không tìm thấy mã ${args.code} để hủy`,
            error: `Không tìm thấy đặt chỗ với mã ${args.code}.`,
          };
        }
        const updated = store.updateReservation(found.id, { status: 'cancelled' });
        return {
          ok: true,
          summary: `Đã hủy đơn ${updated.code} và mở lại bàn ${updated.tableCode}`,
          data: updated,
        };
      }

      case 'get_event_packages': {
        const guests = Number(args.guests) || 15;
        return {
          ok: true,
          summary: `Trả về ${state.eventPackages.length} gói đặt tiệc/sự kiện`,
          data: {
            guests,
            packages: state.eventPackages.map((p) => ({
              ...p,
              estimatedForGuests: p.pricePerGuest * guests,
            })),
          },
        };
      }

      case 'get_restaurant_info': {
        return {
          ok: true,
          summary: 'Lấy thông tin nhà hàng & chính sách đặt cọc',
          data: RESTAURANT_INFO,
        };
      }

      default:
        return { ok: false, summary: `Unknown tool ${name}`, error: 'Tool không tồn tại' };
    }
  };
}

function parseDateFromText(text) {
  const norm = normalizeText(text);
  const isoMatch = text.match(/\b(20\d{2}-\d{2}-\d{2})\b/);
  if (isoMatch) return isoMatch[1];

  const dmMatch = text.match(/\b(\d{1,2})[\/\-](\d{1,2})\b/);
  if (dmMatch) {
    const day = String(Number(dmMatch[1])).padStart(2, '0');
    const month = String(Number(dmMatch[2])).padStart(2, '0');
    const year = new Date().getFullYear();
    return `${year}-${month}-${day}`;
  }

  if (norm.includes('ngay mai') || norm.includes('mai ')) return offsetDateISO(1);
  if (norm.includes('ngay kia') || norm.includes('mot')) return offsetDateISO(2);
  return offsetDateISO(0);
}

function parseTimeSlotFromText(text) {
  const norm = normalizeText(text);
  const exact = text.match(/\b(\d{1,2})[:hH](\d{2})?\b/);
  if (exact) {
    let h = Number(exact[1]);
    const m = exact[2] ? Number(exact[2]) : 30;
    if (h >= 5 && h <= 10 && (norm.includes('toi') || norm.includes('chieu') || h <= 9)) {
      if (h < 11) h += 12;
    }
    const candidate = `${String(h).padStart(2, '0')}:${m >= 15 && m <= 45 ? '30' : '30'}`;
    if (TIME_SLOTS.some((s) => s.id === candidate)) return candidate;
    // Find nearest valid slot
    const targetMins = h * 60 + m;
    let best = '19:30';
    let bestDiff = Infinity;
    for (const s of TIME_SLOTS) {
      const [sh, sm] = s.id.split(':').map(Number);
      const diff = Math.abs(sh * 60 + sm - targetMins);
      if (diff < bestDiff) {
        bestDiff = diff;
        best = s.id;
      }
    }
    return best;
  }
  if (norm.includes('trua')) return '12:30';
  return '19:30';
}

function parseGuestsFromText(text) {
  const match = text.match(/(\d{1,2})\s*(người|nguoi|khách|khach|chỗ|cho|pax)/i);
  if (match) return Number(match[1]);
  return 2;
}

function parseZoneFromText(text) {
  const norm = normalizeText(text);
  if (norm.includes('vip') || norm.includes('phong rieng')) return 'vip';
  if (norm.includes('san vuon') || norm.includes('ngoai troi') || norm.includes('vuon')) return 'garden';
  if (norm.includes('sanh chinh') || norm.includes('trong nha') || norm.includes('cua kinh')) return 'main';
  return 'all';
}

function parseTableCodeFromText(text) {
  const match = text.toUpperCase().match(/\b(VIP-0[1-3]|B0[1-9]|B1[0-1])\b/);
  return match ? match[1] : null;
}

function parsePhoneFromText(text) {
  const cleaned = text.replace(/[\.\-]/g, ' ');
  const match = cleaned.match(/\b(0\d{9,10})\b/) || text.replace(/\s+/g, '').match(/(0\d{9,10})/);
  return match ? match[1] : null;
}

function parseCustomerNameFromText(text) {
  const match = text.match(/(?:tên|ten|anh|chị|chi|là|la)\s+([A-Za-zÀ-ỹ\s]{2,30}?)(?=,|\.|sđt|sdt|điện thoại|0\d{8}|$)/i);
  if (match) return match[1].trim();
  return null;
}

async function runGeminiWithTools({ message, history, executeTool }) {
  const env = typeof process !== 'undefined' && process.env ? process.env : {};
  const apiKey = env.GEMINI_API_KEY;
  if (!apiKey) return null;

  const model = env.GEMINI_MODEL || 'gemini-2.0-flash';
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

  const systemInstruction = {
    parts: [
      {
        text: `Bạn là Trợ lý Concierge AI của nhà hàng fine-dining Mộc Nhiên Dining (Quận 1, TP.HCM).
Luôn trả lời lịch thiệp, ấm áp, ngắn gọn bằng tiếng Việt.
BẮT BUỘC dùng các tool đã cung cấp để kiểm tra bàn trống, tìm thực đơn, đặt bàn, tra cứu hoặc hủy đặt chỗ — không bao giờ bịa dữ liệu.
Ngày hôm nay là ${formatDateISO(new Date())}.`,
      },
    ],
  };

  const contents = [
    ...(history || []).slice(-6).map((h) => ({
      role: h.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: h.text }],
    })),
    { role: 'user', parts: [{ text: message }] },
  ];

  const toolCallsLog = [];
  let action = null;

  for (let turn = 0; turn < 3; turn++) {
    const resp = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction,
        contents,
        tools: [{ functionDeclarations: CHATBOT_TOOL_DECLARATIONS }],
      }),
    });

    if (!resp.ok) return null;
    const json = await resp.json();
    const parts = json?.candidates?.[0]?.content?.parts || [];
    const fnCallPart = parts.find((p) => p.functionCall);

    if (!fnCallPart) {
      const replyText = parts.map((p) => p.text || '').join('').trim();
      return {
        reply: replyText || 'Mộc Nhiên Dining rất hân hạnh được hỗ trợ bạn.',
        toolCalls: toolCallsLog,
        action,
        mode: 'gemini_tool_calling',
      };
    }

    const { name, args } = fnCallPart.functionCall;
    const result = executeTool(name, args || {});
    toolCallsLog.push({ name, args: args || {}, ok: result.ok, summary: result.summary });

    if (name === 'create_reservation' && result.ok) {
      action = { type: 'reservation_created', reservation: result.data };
    } else if (name === 'lookup_reservation' && result.ok) {
      action = { type: 'reservation_found', reservation: result.data };
    } else if (name === 'check_table_availability' && result.ok) {
      action = {
        type: 'availability_checked',
        date: result.data.date,
        timeSlot: result.data.timeSlot,
        guests: result.data.guests,
      };
    }

    contents.push({ role: 'model', parts });
    contents.push({
      role: 'user',
      parts: [{ functionResponse: { name, response: result } }],
    });
  }

  return null;
}

export async function handleChatMessage({ store, message, history = [], context = {} }) {
  const executeTool = createToolExecutor(store);

  // Thử Gemini Tool Calling thật nếu có GEMINI_API_KEY (trên server Node.js)
  const hasGeminiKey = typeof process !== 'undefined' && Boolean(process.env?.GEMINI_API_KEY);
  if (hasGeminiKey) {
    try {
      const geminiResult = await runGeminiWithTools({ message, history, executeTool });
      if (geminiResult) return geminiResult;
    } catch {
      // Fallback sang Built-in Tool Calling Orchestrator
    }
  }

  // Built-in Intelligent Tool-Calling Orchestrator (chạy mượt 100% không cần key)
  const text = String(message || '').trim();
  const norm = normalizeText(text);
  const toolCalls = [];
  let action = null;
  const suggestions = [];

  // 1. Tra cứu hoặc hủy mã đặt chỗ (NV-XXXX)
  const codeMatch = text.toUpperCase().match(/\b(?:NV|MN)-\d{4}\b/);
  if (codeMatch) {
    const code = codeMatch[0];
    const phone = parsePhoneFromText(text) || undefined;

    if (norm.includes('huy') || norm.includes('cancel')) {
      const args = { code, phone };
      const res = executeTool('cancel_reservation', args);
      toolCalls.push({ name: 'cancel_reservation', args, ok: res.ok, summary: res.summary });
      if (res.ok) {
        action = { type: 'reservation_cancelled', reservation: res.data };
        return {
          reply: `Đã hủy thành công đơn đặt chỗ **${res.data.code}** (bàn ${res.data.tableCode} lúc ${res.data.timeSlot} ngày ${res.data.date}). Bàn đã được mở lại trên sơ đồ. Nếu bạn đã đặt cọc trước giờ hẹn 2 tiếng, nhà hàng sẽ hoàn cọc trong 24 giờ.`,
          toolCalls,
          action,
          suggestions: ['Kiểm tra bàn trống tối nay 19:30', 'Tư vấn món đặc trưng'],
          mode: 'builtin_tool_calling',
        };
      }
      return {
        reply: `${res.error} Bạn vui lòng kiểm tra lại mã đặt chỗ nhé.`,
        toolCalls,
        suggestions: ['Tra cứu mã MN-2841'],
        mode: 'builtin_tool_calling',
      };
    }

    const args = { code, phone };
    const res = executeTool('lookup_reservation', args);
    toolCalls.push({ name: 'lookup_reservation', args, ok: res.ok, summary: res.summary });
    if (res.ok) {
      const r = res.data;
      action = { type: 'reservation_found', reservation: r };
      const dishSummary =
        r.preOrderItems?.length > 0
          ? `\n• Món đặt trước: ${r.preOrderItems.map((i) => `${i.name} (x${i.quantity})`).join(', ')}`
          : '\n• Chưa đặt món trước';
      return {
        reply:
          `Tôi đã tra cứu được đặt chỗ **${r.code}** của **${r.customerName}**:\n` +
          `• Bàn: **${r.tableCode}** (${r.zoneLabel}) · ${r.guests} khách\n` +
          `• Thời gian: **${r.timeSlot}** ngày **${r.date}**\n` +
          `• Tiền cọc: **${formatVnd(r.depositAmount)}** (${r.depositPaid ? 'Đã thanh toán' : 'Chờ thanh toán cọc'})` +
          dishSummary,
        toolCalls,
        action,
        suggestions: r.depositPaid
          ? ['Gợi ý thêm món đặc trưng', 'Chính sách đổi giờ & giữ bàn']
          : [`Thanh toán cọc cho mã ${r.code}`, `Hủy đặt chỗ ${r.code}`],
        mode: 'builtin_tool_calling',
      };
    }
    return {
      reply: `Không tìm thấy đặt chỗ với mã **${code}**. Bạn có thể thử mã mẫu **MN-2841** hoặc kiểm tra lại mã đã nhận.`,
      toolCalls,
      suggestions: ['Tra cứu mã MN-2841', 'Tối nay 19:30 cho 4 người còn bàn nào?'],
      mode: 'builtin_tool_calling',
    };
  }

  // 2. Đặt bàn trực tiếp qua chat (khi có ý định đặt bàn + tên hoặc SĐT)
  const wantsBook =
    norm.includes('dat ban') ||
    norm.includes('giu ban') ||
    norm.includes('book') ||
    (parseTableCodeFromText(text) && parsePhoneFromText(text));

  if (wantsBook && (parsePhoneFromText(text) || norm.includes('ten '))) {
    const date = parseDateFromText(text) || context.date || offsetDateISO(0);
    const timeSlot = parseTimeSlotFromText(text) || context.timeSlot || '19:30';
    const guests = parseGuestsFromText(text);
    const zone = parseZoneFromText(text);
    const tableCode = parseTableCodeFromText(text);
    const phone = parsePhoneFromText(text);
    const customerName = parseCustomerNameFromText(text);

    if (!phone || !customerName) {
      const availArgs = { date, timeSlot, guests, zone };
      const avail = executeTool('check_table_availability', availArgs);
      toolCalls.push({ name: 'check_table_availability', args: availArgs, ok: avail.ok, summary: avail.summary });
      const topTables = (avail.data?.availableTables || []).slice(0, 3);
      const tableList = topTables.map((t) => `**${t.code}** (${t.zoneLabel}, ${t.capacity} chỗ)`).join(', ');
      return {
        reply:
          `Vào lúc **${timeSlot}** ngày **${date}** cho **${guests} khách**, nhà hàng còn ${avail.data?.availableCount || 0} bàn trống` +
          (tableList ? `: ${tableList}.` : '.') +
          `\n\nĐể tôi đặt bàn ngay cho bạn, hãy gửi theo mẫu: *"Đặt bàn ${topTables[0]?.code || 'B04'} lúc ${timeSlot} cho ${guests} người, tên Nguyễn An, SĐT 0909123456"*.`,
        toolCalls,
        action: { type: 'availability_checked', date, timeSlot, guests },
        suggestions: [
          `Đặt bàn ${topTables[0]?.code || 'B04'} lúc ${timeSlot} hôm nay cho ${guests} người, tên Minh Quân, SĐT 0909112233`,
        ],
        mode: 'builtin_tool_calling',
      };
    }

    // Kiểm tra xem khách có nhắc tên món muốn đặt trước không
    const state = store.getState();
    const mentionedDishes = state.menuItems
      .filter((m) => norm.includes(normalizeText(m.name).split(' ').slice(0, 2).join(' ')))
      .slice(0, 3)
      .map((m) => m.name);

    const bookArgs = {
      customerName,
      phone,
      date,
      timeSlot,
      guests,
      tableCode: tableCode || undefined,
      zone,
      preOrderDishNames: mentionedDishes,
    };

    const result = executeTool('create_reservation', bookArgs);
    toolCalls.push({ name: 'create_reservation', args: bookArgs, ok: result.ok, summary: result.summary });

    if (!result.ok) {
      // Nếu bị trùng bàn, tự động gọi thêm tool check_table_availability gợi ý bàn khác!
      const altArgs = { date, timeSlot, guests, zone: 'all' };
      const alt = executeTool('check_table_availability', altArgs);
      toolCalls.push({ name: 'check_table_availability', args: altArgs, ok: alt.ok, summary: alt.summary });
      const alts = (alt.data?.availableTables || []).slice(0, 3).map((t) => `**${t.code}** (${t.zoneLabel}, ${t.capacity} chỗ)`).join(', ');
      return {
        reply:
          `Rất tiếc, ${result.error}\n` +
          (alts
            ? `Tôi vừa kiểm tra lại khung giờ **${timeSlot}**, hiện còn các bàn trống phù hợp: ${alts}. Bạn muốn tôi giữ bàn nào thay thế?`
            : `Khung giờ ${timeSlot} đã kín bàn cho ${guests} khách. Bạn có muốn chuyển sang khung giờ 18:30 hoặc 20:30 không?`),
        toolCalls,
        suggestions: alt.data?.availableTables?.[0]
          ? [`Đặt bàn ${alt.data.availableTables[0].code} lúc ${timeSlot} cho ${guests} người, tên ${customerName}, SĐT ${phone}`]
          : ['Kiểm tra bàn trống lúc 20:30 hôm nay'],
        mode: 'builtin_tool_calling',
      };
    }

    const r = result.data;
    action = { type: 'reservation_created', reservation: r };
    return {
      reply:
        `Tuyệt vời! Tôi đã giữ bàn thành công cho bạn:\n` +
        `• Mã đặt chỗ: **${r.code}**\n` +
        `• Bàn: **${r.tableCode}** (${r.zoneLabel}) · ${r.guests} khách\n` +
        `• Thời gian: **${r.timeSlot}** ngày **${r.date}**\n` +
        `• Tiền cọc giữ bàn: **${formatVnd(r.depositAmount)}** (giúp giữ bàn chắc chắn và tránh hủy đột xuất).\n\n` +
        `Bấm nút bên dưới để hoàn tất chuyển khoản cọc VietQR và nhận mã QR Check-in ngay nhé!`,
      toolCalls,
      action,
      suggestions: [`Tra cứu mã ${r.code}`, 'Tư vấn thêm món đặc trưng'],
      mode: 'builtin_tool_calling',
    };
  }

  // 3. Đặt tiệc / sự kiện
  if (norm.includes('tiec') || norm.includes('su kien') || norm.includes('sinh nhat') || norm.includes('bao tron') || norm.includes('doanh nghiep')) {
    const guests = Math.max(10, parseGuestsFromText(text) === 2 ? 15 : parseGuestsFromText(text));
    const args = { guests };
    const res = executeTool('get_event_packages', args);
    toolCalls.push({ name: 'get_event_packages', args, ok: res.ok, summary: res.summary });

    const lines = res.data.packages.map(
      (p) => `• **${p.name}** (${p.guestsRange}): ${formatVnd(p.pricePerGuest)}/khách · Gợi ý: ${p.zoneSuggestion}`
    );
    return {
      reply:
        `Mộc Nhiên Dining cung cấp 3 gói tiệc riêng tư cao cấp:\n${lines.join('\n')}\n\n` +
        `Với khoảng **${guests} khách**, chi phí ước tính từ **${formatVnd(res.data.packages[0].estimatedForGuests)}** (đặt cọc 30%). Bạn có thể điền yêu cầu ngay tại mục **Đặt tiệc & Sự kiện** trên trang để quản lý giữ không gian sớm.`,
      toolCalls,
      action: { type: 'scroll_to', section: 'dat-tiec' },
      suggestions: ['Kiểm tra Phòng VIP tối nay còn trống không?', 'Tư vấn món đặc trưng'],
      mode: 'builtin_tool_calling',
    };
  }

  // 4. Kiểm tra bàn trống theo khung giờ / số khách / khu vực
  if (
    norm.includes('ban trong') ||
    norm.includes('con ban') ||
    norm.includes('kiem tra ban') ||
    norm.includes('so do') ||
    norm.includes('dat ban') ||
    norm.includes('phong vip') ||
    norm.includes('san vuon')
  ) {
    const date = parseDateFromText(text);
    const timeSlot = parseTimeSlotFromText(text);
    const guests = parseGuestsFromText(text);
    const zone = parseZoneFromText(text);
    const args = { date, timeSlot, guests, zone };
    const res = executeTool('check_table_availability', args);
    toolCalls.push({ name: 'check_table_availability', args, ok: res.ok, summary: res.summary });

    const avail = res.data.availableTables;
    action = { type: 'availability_checked', date, timeSlot, guests, zone };

    if (avail.length === 0) {
      return {
        reply: `Khung giờ **${timeSlot}** ngày **${date}** hiện đã hết bàn phù hợp cho **${guests} khách**. Bạn có muốn tôi kiểm tra khung giờ **18:30** hoặc **20:30** không?`,
        toolCalls,
        action,
        suggestions: [`Kiểm tra bàn trống lúc 18:30 cho ${guests} người`, `Kiểm tra bàn trống lúc 20:30 cho ${guests} người`],
        mode: 'builtin_tool_calling',
      };
    }

    const preview = avail
      .slice(0, 5)
      .map((t) => `• **${t.code}** — ${t.zoneLabel} (${t.capacity} chỗ, cọc ${formatVnd(t.depositBase)}) · ${t.view}`)
      .join('\n');

    return {
      reply:
        `Tôi vừa kiểm tra sơ đồ bàn trực tiếp lúc **${timeSlot}** ngày **${date}** cho **${guests} khách** — hiện còn **${avail.length} bàn trống**:\n${preview}\n\n` +
        `Tôi đã đồng bộ bộ lọc lên sơ đồ bàn. Bạn có thể bấm chọn bàn trực tiếp hoặc nhắn tôi đặt ngay (kèm tên & SĐT)!`,
      toolCalls,
      action,
      suggestions: [
        `Đặt bàn ${avail[0].code} lúc ${timeSlot} hôm nay cho ${guests} người, tên Minh Anh, SĐT 0909123456`,
        'Tư vấn món đặc trưng để đặt trước',
      ],
      mode: 'builtin_tool_calling',
    };
  }

  // 5. Tư vấn thực đơn / món ăn
  if (
    norm.includes('mon') ||
    norm.includes('thuc don') ||
    norm.includes('menu') ||
    norm.includes('an gi') ||
    norm.includes('hai san') ||
    norm.includes('bo') ||
    norm.includes('wagyu') ||
    norm.includes('lau') ||
    norm.includes('chay') ||
    norm.includes('salad') ||
    norm.includes('dac trung') ||
    norm.includes('tu van') ||
    norm.includes('goi y') ||
    norm.includes('do uong') ||
    norm.includes('trang mieng')
  ) {
    let category = '';
    if (norm.includes('hai san') || norm.includes('tom') || norm.includes('ca')) category = 'hai-san';
    else if (norm.includes('bo') || norm.includes('wagyu') || norm.includes('cuu') || norm.includes('nuong')) category = 'bo-nuong';
    else if (norm.includes('lau')) category = 'lau';
    else if (norm.includes('sup') || norm.includes('tiem')) category = 'sup-tiem';
    else if (norm.includes('salad') || norm.includes('khai vi') || norm.includes('sashimi')) category = 'khai-vi';
    else if (norm.includes('com') || norm.includes('mi')) category = 'com-mi';
    else if (norm.includes('trang mieng') || norm.includes('do uong') || norm.includes('tra') || norm.includes('vang')) category = 'trang-mieng';

    const signatureOnly = norm.includes('dac trung') || norm.includes('noi bat') || norm.includes('best') || (!category && !norm.includes('chay'));
    const priceMatch = text.match(/(?:dưới|duoi|<)\s*(\d{2,4})\s*(k|nghìn|nghin|000)?/i);
    let maxPrice = 0;
    if (priceMatch) {
      maxPrice = Number(priceMatch[1]) * (priceMatch[1].length <= 3 ? 1000 : 1);
    }

    const query = norm.includes('chay')
      ? 'chay'
      : norm.includes('it calories') || norm.includes('healthy')
        ? 'healthy'
        : category
          ? ''
          : text;

    const args = { query: category ? '' : query, category: category || undefined, signatureOnly, maxPrice: maxPrice || undefined };
    const res = executeTool('search_menu', args);
    toolCalls.push({ name: 'search_menu', args, ok: res.ok, summary: res.summary });

    const lines = res.data.items.map(
      (m) => `• **${m.name}** — **${formatVnd(m.price)}**${m.signature ? ' ★ Đặc trưng' : ''}\n  _${m.description}_`
    );

    return {
      reply:
        `Bếp Mộc Nhiên gợi ý cho bạn những lựa chọn nổi bật nhất:\n${lines.join('\n')}\n\n` +
        `Đặt món trước khi giữ bàn giúp bếp sơ chế nguyên liệu tươi và lên món ngay khi bạn vừa ngồi xuống!`,
      toolCalls,
      action: { type: 'menu_recommended', items: res.data.items },
      suggestions: ['Tối nay 19:30 cho 4 người còn bàn nào?', 'Chính sách đặt cọc thế nào?'],
      mode: 'builtin_tool_calling',
    };
  }

  // 6. Thông tin nhà hàng, giờ mở cửa, địa chỉ, chính sách đặt cọc
  if (
    norm.includes('gio mo cua') ||
    norm.includes('dia chi') ||
    norm.includes('o dau') ||
    norm.includes('dat coc') ||
    norm.includes('chinh sach') ||
    norm.includes('giu ban') ||
    norm.includes('lien he') ||
    norm.includes('sdt')
  ) {
    const res = executeTool('get_restaurant_info', {});
    toolCalls.push({ name: 'get_restaurant_info', args: {}, ok: true, summary: res.summary });
    return {
      reply:
        `**${RESTAURANT_INFO.name}** — ${RESTAURANT_INFO.tagline}\n` +
        `• Địa chỉ: ${RESTAURANT_INFO.address}\n` +
        `• Giờ mở cửa: ${RESTAURANT_INFO.hours}\n` +
        `• Hotline: ${RESTAURANT_INFO.phone}\n` +
        `• Chính sách đặt cọc: Cọc **200.000 ₫** (bàn 2–4 khách) hoặc **500.000 ₫** (Phòng VIP) + **30% giá trị món đặt trước**. Nhà hàng giữ bàn thêm **15 phút** và hoàn cọc 100% nếu báo hủy trước **2 tiếng**.`,
      toolCalls,
      suggestions: ['Tối nay 19:30 cho 4 người còn bàn nào?', 'Tư vấn món đặc trưng', 'Tra cứu mã MN-2841'],
      mode: 'builtin_tool_calling',
    };
  }

  // Mặc định: chào thân thiện
  return {
    reply:
      `Xin chào! Tôi là **Trợ lý Concierge AI của Mộc Nhiên Dining**.\n\nTôi có thể hỗ trợ bạn ngay bây giờ:\n` +
      `• Kiểm tra bàn trống theo ngày, giờ & số khách\n` +
      `• Tư vấn món ăn theo khẩu vị & ngân sách\n` +
      `• Đặt bàn, chống trùng bàn & tính tiền cọc ngay trong khung chat\n` +
      `• Tra cứu hoặc hủy đặt chỗ bằng mã (ví dụ **MN-2841**)`,
    toolCalls,
    suggestions: [
      'Tối nay 19:30 cho 4 người còn bàn nào?',
      'Tư vấn món đặc trưng cho 2 người',
      'Đặt bàn B04 lúc 19:30 hôm nay cho 4 người, tên Minh, SĐT 0909123456',
      'Tra cứu mã MN-2841',
    ],
    mode: 'builtin_tool_calling',
  };
}
