import {
  FiGrid, FiCalendar, FiBookOpen, FiUsers, FiHome, FiDollarSign,
  FiBarChart2, FiUserCheck, FiDroplet, FiMapPin, FiSettings,
  FiShield, FiTrendingUp,
} from 'react-icons/fi';

import type { ReactNode } from 'react';

interface Item {
  icon: ReactNode;
  name: string;
  desc: string;
  roles: string[];
}

const ALL = ['OWNER', 'BRANCH_DIRECTOR', 'MANAGER', 'RECEPTION', 'CASHIER', 'CLEANER'];
const PAGES: Item[] = [
  { icon: <FiGrid />, name: 'Bosh sahifa', roles: ALL,
    desc: "Kunlik holat bir qarashda. Bosh direktorga: barcha filiallar sharhi (xonalar, bandlik, tushum-chiqim). Boshqalarga: bugungi kelish-ketishlar, xonalar, tozalash." },
  { icon: <FiCalendar />, name: 'Shaxmatka', roles: ['BRANCH_DIRECTOR', 'MANAGER', 'RECEPTION'],
    desc: "Asosiy ish ekrani. Chapda xonalar, tepada kunlar. Bo'sh katakni bossangiz — yangi bron. Band blok ustiga borsangiz — mehmon haqida ma'lumot, bossangiz — bronni uzaytirish va to'lov olish. Boshqa xodim bron qilsa ekran o'zi yangilanadi." },
  { icon: <FiBookOpen />, name: 'Bronlar', roles: ['BRANCH_DIRECTOR', 'MANAGER', 'RECEPTION'],
    desc: "Barcha bronlar jadvali. Har qatorda tugmalar: 💲 to'lov olish, ⏱ uzaytirish, 🔁 xona almashtirish, check-in/check-out, 🖨 kvitansiya chop etish. Yangi bron oynasida xonalar bo'sh/bandligi va avans olish ham bor." },
  { icon: <FiUsers />, name: 'Mehmonlar', roles: ['BRANCH_DIRECTOR', 'MANAGER', 'RECEPTION'],
    desc: "Mehmonlar bazasi: ism/telefon/hujjat bo'yicha qidiruv, 📷 pasport skanini yuklash, qora ro'yxat (barcha filiallarda amal qiladi)." },
  { icon: <FiHome />, name: 'Xonalar', roles: ['BRANCH_DIRECTOR', 'MANAGER', 'RECEPTION', 'CASHIER', 'CLEANER'],
    desc: "Xona turlari (narxlari bilan) va xonalar ro'yxati. Manager yangi tur/xona qo'shadi, holatini o'zgartiradi (masalan remontga chiqarish)." },
  { icon: <FiDollarSign />, name: 'Kassa', roles: ['BRANCH_DIRECTOR', 'CASHIER', 'MANAGER'],
    desc: "Kassir ish kunini SMENA OCHISH bilan boshlaydi. To'lovlar (so'm/dollar) va chiqimlar (maosh, kommunal...) shu yerda. Kun oxirida smena yopiladi: kassadagi naqd sanaladi, tizim kutilgan bilan solishtirib kamomad/ortiqchani ko'rsatadi." },
  { icon: <FiBarChart2 />, name: 'Hisobotlar', roles: ['OWNER', 'BRANCH_DIRECTOR', 'MANAGER'],
    desc: "Davr tanlab: kirim-chiqim-foyda, bandlik foizi, qaysi kanaldan qancha mijoz kelgani, qarzdorlar. Har jadvalni Excel qilib yuklab olish mumkin. E-mehmon tugmasi — chet elliklar ro'yxati." },
  { icon: <FiTrendingUp />, name: 'Analitika', roles: ['OWNER', 'BRANCH_DIRECTOR'],
    desc: "Chartlar: to'lovlar dinamikasi (kirim/chiqim/foyda) va mijoz oqimi (bronlar/check-inlar). Kunlik-haftalik-oylik-yillik filtr." },
  { icon: <FiUserCheck />, name: 'Xodimlar', roles: ['OWNER', 'BRANCH_DIRECTOR', 'MANAGER'],
    desc: "Bosh direktor bu yerda faqat filial direktorlarini tayinlaydi/bloklaydi. Filial direktori esa o'z jamoasini (manager, reception, kassir, farrosh) boshqaradi va managerga 'Kassa' huquqini beradi." },
  { icon: <FiDroplet />, name: 'Tozalash', roles: ['BRANCH_DIRECTOR', 'MANAGER', 'CLEANER'],
    desc: "Mehmon chiqqanda xona avtomatik shu ro'yxatga tushadi. Farrosh 'Tozaladim' bosadi — xona yana bo'sh bo'ladi. Tarix: qaysi xonani kim qachon tozalagan." },
  { icon: <FiMapPin />, name: 'Filiallar', roles: ['OWNER'],
    desc: "Yangi filial ochish, tahrirlash, sozlamalariga o'tish. Filial direktori tayinlash — Xodimlar sahifasida." },
  { icon: <FiSettings />, name: 'Sozlamalar', roles: ['OWNER', 'BRANCH_DIRECTOR'],
    desc: "Filial qoidalari: standart check-in/check-out vaqtlari, manager chegirma limiti. Kech chiqqan mehmonga soatlik tarif avtomatik qo'shiladi." },
  { icon: <FiShield />, name: 'Audit', roles: ['OWNER', 'BRANCH_DIRECTOR'],
    desc: "Nazorat jurnali: kim qachon nima qildi — bron o'chirish, narx o'zgartirish, chegirma, smena farqi... Hech narsa izsiz qolmaydi." },
];

export default function HelpModal({ role, onClose }: { role: string; onClose: () => void }) {
  const pages = PAGES.filter((p) => p.roles.includes(role));
  return (
    <div className="overlay" onClick={onClose}>
      <div className="modal" style={{ width: 'min(640px, 94vw)' }} onClick={(e) => e.stopPropagation()}>
        <h2>Marmaris bilan tanishuv</h2>
        <p style={{ color: 'var(--ink-soft)', marginBottom: 16, fontSize: 13.5 }}>
          Sizning rolingizga ochiq sahifalar va ularning vazifasi. Bu oynani istalgan payt
          chap pastdagi <b>?</b> tugmasi bilan qayta ochasiz.
        </p>
        <div style={{ display: 'grid', gap: 10 }}>
          {pages.map((p) => (
            <div key={p.name} style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
              <span
                style={{
                  flexShrink: 0, width: 34, height: 34, display: 'grid', placeItems: 'center',
                  background: 'var(--brass-soft)', color: 'var(--brass-dark)', borderRadius: 9, fontSize: 16,
                }}
              >
                {p.icon}
              </span>
              <div>
                <div style={{ fontWeight: 800 }}>{p.name}</div>
                <div style={{ fontSize: 13, color: 'var(--ink-soft)', lineHeight: 1.5 }}>{p.desc}</div>
              </div>
            </div>
          ))}
        </div>
        <div className="foot">
          <button className="btn brass" onClick={onClose}>Tushunarli, boshladik</button>
        </div>
      </div>
    </div>
  );
}
