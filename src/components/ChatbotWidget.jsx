import React, { useEffect, useRef, useState } from 'react';
import { Bot, CreditCard, Plus, Send, Sparkles, X } from 'lucide-react';
import { api, formatVnd } from '../api.js';

const INITIAL_SUGGESTIONS = [
  'Tối nay 19:30 cho 4 người còn bàn nào?',
  'Tư vấn món đặc trưng để đặt trước',
  'Đặt bàn B04 lúc 19:30 hôm nay cho 4 người, tên Minh, SĐT 0909123456',
  'Tra cứu mã MN-2841',
];

function renderInlineFormatting(text) {
  const parts = String(text || '').split(/(\*\*[^*]+\*\*|_[^_]+_)/g);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={i}>{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith('_') && part.endsWith('_') && part.length > 2) {
      return (
        <em key={i} style={{ color: 'var(--stone)' }}>
          {part.slice(1, -1)}
        </em>
      );
    }
    return <React.Fragment key={i}>{part}</React.Fragment>;
  });
}

function renderFormattedMessage(text) {
  const lines = String(text || '').split('\n');
  return (
    <div className="chat-text-flow">
      {lines.map((rawLine, idx) => {
        const line = rawLine.trim();
        if (!line) return <div key={idx} className="chat-line-gap" />;
        if (line.startsWith('•')) {
          return (
            <div key={idx} className="chat-bullet-row">
              <span className="chat-bullet-dot" aria-hidden="true">
                •
              </span>
              <span className="chat-bullet-body">{renderInlineFormatting(line.slice(1).trim())}</span>
            </div>
          );
        }
        return (
          <p key={idx} className="chat-paragraph">
            {renderInlineFormatting(line)}
          </p>
        );
      })}
    </div>
  );
}

export default function ChatbotWidget({
  bookingContext,
  onSyncFilterFromBot,
  onReservationCreatedFromBot,
  onAddDishFromBot,
}) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [messages, setMessages] = useState([
    {
      id: 'welcome',
      role: 'assistant',
      text:
        'Xin chào! Tôi là **Trợ lý Concierge AI của Mộc Nhiên Dining**.\n\n' +
        'Tôi có thể kiểm tra bàn trống theo khung giờ, gợi ý món đặc trưng, tra cứu mã đặt chỗ hoặc đặt bàn trực tiếp giúp bạn 24/7.',
      suggestions: INITIAL_SUGGESTIONS,
    },
  ]);

  const listRef = useRef(null);

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages, open, sending]);

  async function sendMessage(rawText) {
    const text = String(rawText || input).trim();
    if (!text || sending) return;

    const userMsg = { id: `u-${Date.now()}`, role: 'user', text };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setSending(true);

    try {
      const res = await api.sendChat({
        message: text,
        history: nextHistory.slice(-6).map((m) => ({ role: m.role, text: m.text })),
        context: bookingContext,
      });

      const botMsg = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        text: res.reply,
        action: res.action || null,
        suggestions: res.suggestions || [],
      };
      setMessages((prev) => [...prev, botMsg]);

      if (res.action?.type === 'availability_checked') {
        onSyncFilterFromBot({
          date: res.action.date,
          timeSlot: res.action.timeSlot,
          guests: res.action.guests,
          zone: res.action.zone || 'all',
        });
      } else if (res.action?.type === 'reservation_created' || res.action?.type === 'reservation_cancelled') {
        onSyncFilterFromBot({ refreshOnly: true });
      }
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'assistant',
          text: `Xin lỗi, hiện không thể kết nối trợ lý: ${err.message}`,
        },
      ]);
    } finally {
      setSending(false);
    }
  }

  return (
    <>
      {!open && (
        <button
          type="button"
          className="chat-fab"
          onClick={() => setOpen(true)}
          aria-label="Mở Trợ lý AI đặt bàn và tư vấn món"
        >
          <span className="chat-fab-pulse" aria-hidden="true" />
          <Sparkles size={17} style={{ color: '#E6C786', position: 'relative' }} />
          <span style={{ position: 'relative' }}>Trợ lý AI 24/7</span>
        </button>
      )}

      {open && (
        <aside className="chat-panel" aria-label="Trợ lý Concierge AI Mộc Nhiên Dining">
          <div className="chat-head">
            <div style={{ display: 'flex', alignItems: 'center', gap: 11 }}>
              <span className="chat-avatar">
                <Bot size={18} />
              </span>
              <div>
                <p className="chat-head-title">Concierge AI · Mộc Nhiên</p>
                <p className="chat-head-sub">
                  <span className="chat-online-dot" aria-hidden="true" />
                  Đặt bàn &amp; Tư vấn món 24/7
                </p>
              </div>
            </div>
            <button
              type="button"
              className="chat-close-btn"
              onClick={() => setOpen(false)}
              aria-label="Đóng khung chat"
            >
              <X size={16} />
            </button>
          </div>

          <div className="chat-messages" ref={listRef}>
            {messages.map((m) => (
              <div key={m.id} className={`chat-bubble ${m.role}`}>
                {renderFormattedMessage(m.text)}

                {m.action?.type === 'reservation_created' && m.action.reservation && (
                  <div style={{ marginTop: 12 }}>
                    <button
                      type="button"
                      className="btn-gold"
                      style={{ height: 36, padding: '0 14px', fontSize: 12.5, width: '100%' }}
                      onClick={() => onReservationCreatedFromBot(m.action.reservation)}
                    >
                      <CreditCard size={14} />
                      <span>Thanh toán cọc {formatVnd(m.action.reservation.depositAmount)} &amp; nhận QR</span>
                    </button>
                  </div>
                )}

                {m.action?.type === 'menu_recommended' && m.action.items?.length > 0 && (
                  <div className="chat-chips-row">
                    {m.action.items.slice(0, 3).map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        className="add-dish-btn"
                        style={{ fontSize: 12 }}
                        onClick={() => onAddDishFromBot(item.id)}
                      >
                        <Plus size={12} /> Thêm {item.name.split(' ').slice(0, 3).join(' ')}
                      </button>
                    ))}
                  </div>
                )}

                {m.suggestions?.length > 0 && (
                  <div className="chat-chips-row">
                    {m.suggestions.map((s) => (
                      <button
                        key={s}
                        type="button"
                        className="chat-suggestion-chip"
                        onClick={() => sendMessage(s)}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}

            {sending && (
              <div className="chat-bubble assistant chat-typing-bubble" aria-label="Trợ lý đang trả lời">
                <span className="typing-dot" />
                <span className="typing-dot" />
                <span className="typing-dot" />
              </div>
            )}
          </div>

          <form
            className="chat-input-bar"
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage(input);
            }}
          >
            <input
              className="text-input"
              style={{ height: 42, fontSize: 13.5 }}
              placeholder="Hỏi bàn trống, tư vấn món hoặc đặt bàn..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
            />
            <button
              type="submit"
              className="btn-gold"
              style={{ height: 42, padding: '0 15px', borderRadius: 12, flexShrink: 0 }}
              disabled={sending || !input.trim()}
              aria-label="Gửi tin nhắn"
            >
              <Send size={15} />
            </button>
          </form>
        </aside>
      )}
    </>
  );
}
