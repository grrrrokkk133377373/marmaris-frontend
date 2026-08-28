import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FiChevronLeft, FiChevronRight, FiPlus } from 'react-icons/fi';
import { io, type Socket } from 'socket.io-client';
import { addDays, format, startOfDay } from 'date-fns';
import { api, SOCKET_URL } from '../api';
import BookingModal from '../components/BookingModal';
import ExtendPayModal from '../components/ExtendPayModal';

interface Room {
  id: string;
  number: string;
  floor: number;
  status: string;
  roomType: { name: string };
}
interface Bk {
  id: string;
  roomId: string;
  status: string;
  type: string;
  channel: string;
  plannedCheckIn: string;
  plannedCheckOut: string;
  actualCheckIn?: string | null;
  totalPrice: string;
  mainGuest: { firstName: string; lastName: string };
}

const DAYS = 14;

const CHANNEL_UZ: Record<string, string> = {
  WALK_IN: "Ko'chadan (walk-in)",
  TELEGRAM: 'Telegram',
  INSTAGRAM: 'Instagram',
  WEBSITE: 'Sayt orqali',
  YANDEX_MAP: 'Yandex Map',
  BOOKING_COM: 'Booking.com',
};

const fdt = (s: string) =>
  new Date(s).toLocaleString('uz-UZ', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });

export default function Chessboard() {
  const { t } = useTranslation();
  const [start, setStart] = useState(() => startOfDay(new Date()));
  const [rooms, setRooms] = useState<Room[]>([]);
  const [bookings, setBookings] = useState<Bk[]>([]);
  const [modal, setModal] = useState<{ roomId?: string; date?: Date } | null>(null);
  const [tip, setTip] = useState<{ x: number; y: number; b: Bk } | null>(null);
  const [extendId, setExtendId] = useState<string | null>(null);

  const end = useMemo(() => addDays(start, DAYS), [start]);

  const load = useCallback(() => {
    api
      .get('/bookings/chessboard', {
        params: { from: start.toISOString(), to: end.toISOString() },
      })
      .then((r) => {
        setRooms(r.data.rooms);
        setBookings(r.data.bookings);
      });
  }, [start, end]);

  useEffect(load, [load]);

  // Real-time: boshqa reception bron qilsa darhol yangilanadi
  useEffect(() => {
    const s: Socket = io(SOCKET_URL, {
      auth: { token: localStorage.getItem('token') },
    });
    s.on('sync', load);
    return () => {
      s.disconnect();
    };
  }, [load]);

  const days = useMemo(
    () => Array.from({ length: DAYS }, (_, i) => addDays(start, i)),
    [start],
  );

  /** Har xona uchun bron bloklari: qaysi kundan boshlanib nechta kun davom etadi */
  function blocksFor(roomId: string) {
    return bookings
      .filter((b) => b.roomId === roomId)
      .map((b) => {
        const ci = new Date(b.plannedCheckIn);
        const co = new Date(b.plannedCheckOut);
        const startIdx = Math.max(
          Math.floor((ci.getTime() - start.getTime()) / 86400000),
          0,
        );
        const endIdx = Math.min(
          Math.ceil((co.getTime() - start.getTime()) / 86400000),
          DAYS,
        );
        return { ...b, startIdx, span: Math.max(endIdx - startIdx, 1) };
      })
      .filter((b) => b.startIdx < DAYS && b.span > 0);
  }

  return (
    <>
      <div className="topbar">
        <h1>{t('chessboard')}</h1>
        <div className="actions">
          <button className="btn ghost sm" onClick={() => setStart(addDays(start, -7))}>
            <FiChevronLeft />
          </button>
          <span style={{ fontWeight: 700 }}>
            {format(start, 'dd.MM')} — {format(addDays(start, DAYS - 1), 'dd.MM.yyyy')}
          </span>
          <button className="btn ghost sm" onClick={() => setStart(addDays(start, 7))}>
            <FiChevronRight />
          </button>
          <button className="btn brass" onClick={() => setModal({})}>
            <FiPlus /> {t('newBooking')}
          </button>
        </div>
      </div>

      <div className="card chess">
        <table>
          <thead>
            <tr>
              <th style={{ minWidth: 90 }}>{t('room')}</th>
              {days.map((d) => (
                <th key={d.toISOString()}>
                  {format(d, 'dd')}
                  <br />
                  <span style={{ fontWeight: 500 }}>{format(d, 'EE')}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rooms.map((room) => {
              const blocks = blocksFor(room.id);
              return (
                <tr key={room.id}>
                  <td className="room-cell">
                    <span className={`dot ${room.status}`} />
                    {room.number}
                    <small>{room.roomType.name}</small>
                  </td>
                  {days.map((d, idx) => {
                    // Bir kunda bir nechta bron (soatlik) bo'lishi mumkin — hammasi chiziladi
                    const cellBlocks = blocks.filter((b) => b.startIdx === idx);
                    return (
                      <td
                        key={idx}
                        className="slot"
                        onClick={() => setModal({ roomId: room.id, date: d })}
                      >
                        {cellBlocks.map((blk, bi) => (
                          <div
                            key={blk.id}
                            className={`blk ${blk.status}`}
                            style={{
                              width: `calc(${blk.span * 100}% - 4px)`,
                              ...(cellBlocks.length > 1
                                ? {
                                    top: `${4 + bi * (36 / cellBlocks.length)}px`,
                                    bottom: 'auto',
                                    height: `${36 / cellBlocks.length - 3}px`,
                                    fontSize: 10,
                                    padding: '1px 6px',
                                  }
                                : {}),
                            }}
                            onClick={(e) => {
                              // Band blok bosilganda yangi bron EMAS — uzaytirish oynasi
                              e.stopPropagation();
                              setTip(null);
                              setExtendId(blk.id);
                            }}
                            onMouseEnter={(e) =>
                              setTip({ x: e.clientX, y: e.clientY, b: blk })
                            }
                            onMouseMove={(e) =>
                              setTip((t) => (t ? { ...t, x: e.clientX, y: e.clientY } : t))
                            }
                            onMouseLeave={() => setTip(null)}
                          >
                            {blk.mainGuest.lastName} {blk.mainGuest.firstName[0]}.
                          </div>
                        ))}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
        {rooms.length === 0 && <div className="empty">Xonalar hali qo'shilmagan</div>}
      </div>

      <div style={{ display: 'flex', gap: 16, marginTop: 12, fontSize: 12.5 }}>
        <span><span className="dot AVAILABLE" /> {t('available')}</span>
        <span><span className="dot OCCUPIED" /> {t('occupied')}</span>
        <span><span className="dot DIRTY" /> {t('dirty')}</span>
        <span><span className="dot MAINTENANCE" /> {t('maintenance')}</span>
        <span style={{ marginLeft: 'auto' }}>
          <span className="badge info">BOOKED</span>{' '}
          <span className="badge ok">LIVING</span>
        </span>
      </div>

      {/* Hover tooltip: kim, qachon keldi/ketadi (aniq soat), qayerdan kelgan */}
      {tip && (
        <div
          className="chess-tip"
          style={{
            left: Math.min(tip.x + 14, window.innerWidth - 260),
            top: Math.min(tip.y + 14, window.innerHeight - 170),
          }}
        >
          <div className="name">
            {tip.b.mainGuest.lastName} {tip.b.mainGuest.firstName}
          </div>
          <div className="row">
            <span>Keladi / keldi:</span>
            <b>{fdt(tip.b.actualCheckIn ?? tip.b.plannedCheckIn)}</b>
          </div>
          <div className="row">
            <span>Ketadi:</span>
            <b>{fdt(tip.b.plannedCheckOut)}</b>
          </div>
          <div className="row">
            <span>Narx:</span>
            <b>{Number(tip.b.totalPrice).toLocaleString('uz-UZ')} so'm</b>
          </div>
          <div className="chan">
            <span className={`badge ${tip.b.status === 'LIVING' ? 'ok' : 'info'}`}>
              {tip.b.status === 'LIVING' ? 'Yashamoqda' : 'Bron qilingan'}
            </span>{' '}
            <span className="badge brass">{CHANNEL_UZ[tip.b.channel] ?? tip.b.channel}</span>
          </div>
        </div>
      )}

      {modal && (
        <BookingModal
          initialRoomId={modal.roomId}
          initialDate={modal.date}
          onClose={() => setModal(null)}
          onSaved={() => {
            setModal(null);
            load();
          }}
        />
      )}
      {extendId && (
        <ExtendPayModal
          bookingId={extendId}
          onClose={() => setExtendId(null)}
          onDone={() => {
            setExtendId(null);
            load();
          }}
        />
      )}
    </>
  );
}
