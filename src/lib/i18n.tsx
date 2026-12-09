"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { PatientView } from "@/domain/queue";

export type Lang = "vi" | "en";
type Two = readonly [string, string];

const vi = {
  clinicSub: "Phòng khám cộng đồng",
  themeLabel: "Giao diện sáng",
  open: "Đang mở cửa",
  closed: "Đang đóng cửa",
  paused: "Hàng đợi đang tạm dừng",
  railLbl: "ĐANG GỌI",
  findW: "Xem lượt",
  findA: "của bạn",
  findLead: "Quét mã QR trên phiếu số bằng camera điện thoại, hoặc nhập số bên dưới.",
  see: "Xem lượt",
  numberLabel: "Số thứ tự",
  yourNo: "SỐ CỦA BẠN",
  scan: "QUÉT MÃ QR",
  min: "phút",
  people: "người",
  listen: "Nghe đọc",
  other: "Đổi số khác",
  est: "Thời gian chỉ là ước tính, tính theo trung bình 5 phút cho mỗi bệnh nhân.",
  nowTitle: "Phòng khám lúc này",
  calling: "Đang gọi số",
  waiting: "Đang chờ",
  newWait: "Lấy số mới chờ",
  hoursT: "Giờ làm việc",
  hours: "Thứ Hai – Thứ Sáu: 07:30–11:30 và 13:30–17:00. Thứ Bảy: 07:30–11:30. Chủ nhật nghỉ.",
  bestT: "Muốn chờ ít?",
  best: "Chiều sau 14:00 thường vắng nhất. 8:00–10:00 sáng đông nhất.",
  emerT: "Cấp cứu",
  emer: "Khó thở, đau ngực, chảy máu nhiều: gọi 115 hoặc báo ngay lễ tân, không cần chờ số.",
  foot: "Chỉ hiện số thứ tự — không lưu tên hay thông tin bệnh nhân.",
  errEmpty: "Hãy nhập số trên phiếu.",
  errNotFound: "Không tìm thấy phiếu này. Hãy kiểm tra lại số trên phiếu.",
  errNetwork: "Không kết nối được máy chủ. Đang thử lại…",
  errServer: "Máy chủ đang gặp lỗi. Hãy thử lại sau ít phút hoặc hỏi lễ tân.",
  loading: "Đang tải…",
  pausedNote: "Hàng đợi đang tạm dừng nên thời gian chờ có thể lâu hơn dự kiến. Trang sẽ tự cập nhật khi hàng đợi chạy lại.",
  noVoice: "Máy của bạn chưa có giọng đọc cho ngôn ngữ này.",
  voiceOff: "Không phát được âm thanh trên máy này.",
  sayNo: (n: string) => `Số của bạn là ${n}. `,
  badge: {
    WAIT: "Còn thời gian",
    SOON: "Sắp tới lượt",
    TURN: "Đến lượt bạn",
    CALLED: "Đang gọi bạn",
    SERVING: "Đang khám",
    DONE: "Đã khám xong",
    SKIPPED: "Bị bỏ qua",
    CANCELLED: "Đã hủy",
    EXPIRED: "Hết hạn",
  } satisfies Record<PatientView, string>,
  head: {
    WAIT: (a: number, m: number): Two => [`${a} người`, `~${m} phút`],
    SOON: (): Two => ["Sắp tới", "lượt bạn"],
    TURN: (): Two => ["Đến lượt", "bạn rồi!"],
    CALLED: (): Two => ["Mời vào", "khám ngay"],
    SERVING: (): Two => ["Bạn đang", "được khám"],
    DONE: (): Two => ["Đã khám", "xong"],
    SKIPPED: (): Two => ["Lượt đã", "bị bỏ qua"],
    CANCELLED: (): Two => ["Lượt đã", "bị hủy"],
    EXPIRED: (): Two => ["Phiếu đã", "hết hạn"],
  },
  lead: {
    WAIT: (a: number, _m: number, at: string) =>
      `Còn ${a} người trước bạn, dự kiến đến lượt khoảng ${at}. Bạn có thể đi đâu đó, không cần ngồi chờ — hãy quay lại trước giờ đó.`,
    SOON: (a: number, m: number) => `Còn ${a} người trước bạn, khoảng ${m} phút. Hãy quay lại phòng khám ngay.`,
    TURN: () => "Không còn ai trước bạn. Hãy ở gần quầy, lễ tân sắp gọi số của bạn.",
    CALLED: (_a: number, _m: number, left: string) =>
      left
        ? `Số của bạn đang được gọi. Hãy đến quầy trong ${left}, nếu không lượt có thể bị bỏ qua.`
        : "Số của bạn đã được gọi. Hãy đến quầy ngay, nếu không lượt có thể bị bỏ qua.",
    SERVING: () => "Bác sĩ đang khám cho bạn.",
    DONE: () => "Cảm ơn bạn. Chúc bạn mau khoẻ.",
    SKIPPED: () => "Bạn không có mặt khi được gọi. Hãy báo lễ tân để lấy số mới — số mới sẽ xếp cuối hàng.",
    CANCELLED: () => "Lượt này đã bị hủy. Hãy liên hệ lễ tân nếu bạn vẫn muốn khám.",
    EXPIRED: () => "Phiếu này thuộc một ngày đã qua và không còn hiệu lực. Nếu cần khám, hãy lấy số mới ở quầy lễ tân.",
  },
  staff: {
    title: "Màn hình lễ tân",
    sub: "Một hàng đợi, một bác sĩ, gọi theo thứ tự số, không ưu tiên.",
    callNext: "Gọi số tiếp theo",
    issue: "Cấp số mới",
    pause: "Tạm dừng hàng đợi",
    resume: "Tiếp tục hàng đợi",
    listT: "Danh sách lượt hôm nay",
    cNo: "Số",
    cSt: "Trạng thái",
    cAt: "Giờ cấp",
    cAct: "Thao tác",
    logT: "Lịch sử thay đổi",
    noneCalled: "Chưa gọi bệnh nhân nào",
    nextNo: (n: string) => `Số tiếp theo: ${n}`,
    noWaiting: "Không có bệnh nhân đang chờ",
    servingNote: "Bấm \"Khám xong\" khi bác sĩ khám xong để gọi người tiếp theo.",
    timeLeft: "Thời gian còn lại để bệnh nhân có mặt",
    timeUp: "Đã hết thời gian chờ",
    alert: (n: string) =>
      `Đã hết 5 phút. Số ${n} chưa có mặt — bạn có thể xác nhận bỏ qua. Hệ thống không tự bỏ qua.`,
    present: "Bệnh nhân có mặt",
    skip: "Bỏ qua",
    skipLocked: "Chỉ bỏ qua được sau khi hết 5 phút",
    confirm: (n: string) => `Xác nhận bỏ qua số ${n}? Lượt này sẽ chuyển sang "Bị bỏ qua".`,
    confirmYes: "Xác nhận bỏ qua",
    no: "Không",
    finish: "Khám xong",
    cancel: "Hủy lượt",
    reissue: "Đăng ký lại (số mới)",
    reissued: (n: string) => `Đã cấp số mới ${n}`,
    from: (n: string) => `(đăng ký lại từ ${n})`,
    issued: (n: string) => `Đã cấp số ${n}.`,
    printLink: "Mở trang của phiếu",
    status: {
      WAITING: "Đang chờ",
      CALLED: "Đang chờ phản hồi",
      SERVING: "Đang được phục vụ",
      DONE: "Đã khám xong",
      SKIPPED: "Bị bỏ qua",
      CANCELLED: "Đã hủy",
    },
    errors: {
      PAUSED: "Hàng đợi đang tạm dừng — không thể gọi bệnh nhân mới.",
      BUSY: "Đang có bệnh nhân được gọi hoặc đang khám. Hãy hoàn tất lượt đó trước.",
      EMPTY: "Không có bệnh nhân đang chờ.",
      NOT_FOUND: "Không tìm thấy lượt này.",
      INVALID_STATE: "Lượt này đã được xử lý bởi thao tác khác. Danh sách đã được cập nhật.",
      TOO_EARLY: "Chưa hết 5 phút — chưa thể bỏ qua.",
      ALREADY_REISSUED: "Lượt này đã được đăng ký lại.",
      BAD_REQUEST: "Yêu cầu không hợp lệ.",
      NETWORK: "Không kết nối được máy chủ.",
      FULL: "Đã cấp hết số thứ tự cho hôm nay.",
    },
    log: {
      ISSUED: (n: string) => `Cấp số mới ${n}`,
      CALLED: (n: string) => `Gọi số ${n} — bắt đầu đếm 5 phút`,
      PRESENT: (n: string) => `Số ${n} có mặt — chuyển sang Đang được phục vụ`,
      FINISHED: (n: string) => `Số ${n} khám xong`,
      SKIPPED: (n: string) => `Xác nhận bỏ qua số ${n} sau 5 phút vắng mặt`,
      CANCELLED: (n: string) => `Hủy lượt số ${n}`,
      REISSUED: (n: string, old: string) => `Đăng ký lại số ${old} (bị bỏ qua) → cấp số mới ${n} ở cuối hàng`,
      PAUSED: () => "Tạm dừng hàng đợi",
      RESUMED: () => "Tiếp tục hàng đợi",
    },
  },
};

export type Dict = typeof vi;

const peopleBefore = (a: number) => `${a} ${a === 1 ? "person" : "people"} before you`;

const en: Dict = {
  clinicSub: "Community clinic",
  themeLabel: "Light mode",
  open: "Open now",
  closed: "Closed now",
  paused: "The queue is paused",
  railLbl: "SERVING",
  findW: "Check",
  findA: "your turn",
  findLead: "Scan the QR code on your ticket with your phone camera, or type the number below.",
  see: "See my turn",
  numberLabel: "Ticket number",
  yourNo: "YOUR NUMBER",
  scan: "SCAN QR",
  min: "min",
  people: "people",
  listen: "Read aloud",
  other: "Another number",
  est: "Times are estimates, based on an average of 5 minutes per patient.",
  nowTitle: "The clinic right now",
  calling: "Now calling",
  waiting: "Waiting",
  newWait: "New ticket waits",
  hoursT: "Opening hours",
  hours: "Monday – Friday: 07:30–11:30 and 13:30–17:00. Saturday: 07:30–11:30. Closed Sunday.",
  bestT: "Shorter wait?",
  best: "Afternoons after 14:00 are quietest. 8:00–10:00 is busiest.",
  emerT: "Emergency",
  emer: "Trouble breathing, chest pain or heavy bleeding: call 115 or tell reception now, no ticket needed.",
  foot: "Shows ticket numbers only — stores no names or patient details.",
  errEmpty: "Please type the number on your ticket.",
  errNotFound: "This ticket was not found. Please check the number on your ticket.",
  errNetwork: "Cannot reach the server. Retrying…",
  errServer: "The server has a problem. Please try again in a few minutes or ask reception.",
  loading: "Loading…",
  pausedNote: "The queue is paused, so your wait may be longer than estimated. This page updates by itself when the queue resumes.",
  noVoice: "Your phone has no voice for this language yet.",
  voiceOff: "Sound could not play on this device.",
  sayNo: (n) => `Your number is ${n}. `,
  badge: {
    WAIT: "Plenty of time",
    SOON: "Almost your turn",
    TURN: "Your turn",
    CALLED: "Calling you",
    SERVING: "With doctor",
    DONE: "Finished",
    SKIPPED: "Skipped",
    CANCELLED: "Cancelled",
    EXPIRED: "Expired",
  },
  head: {
    WAIT: (a, m) => [`${a} ahead`, `~${m} min`],
    SOON: () => ["Almost", "your turn"],
    TURN: () => ["It’s", "your turn!"],
    CALLED: () => ["Please", "go in now"],
    SERVING: () => ["You’re", "with the doctor"],
    DONE: () => ["All", "done"],
    SKIPPED: () => ["Turn", "skipped"],
    CANCELLED: () => ["Turn", "cancelled"],
    EXPIRED: () => ["Ticket", "expired"],
  },
  lead: {
    WAIT: (a, _m, at) =>
      `${peopleBefore(a)}, expected turn around ${at}. You can step out — no need to sit and wait — just be back before then.`,
    SOON: (a, m) => `${peopleBefore(a)}, about ${m} minutes. Please come back to the clinic now.`,
    TURN: () => "No one is before you. Stay near the desk — reception will call your number soon.",
    CALLED: (_a, _m, left) =>
      left
        ? `Your number is being called. Please come to the desk within ${left} or your turn may be skipped.`
        : "Your number has been called. Please come to the desk now or your turn may be skipped.",
    SERVING: () => "The doctor is seeing you now.",
    DONE: () => "Thank you. Get well soon.",
    SKIPPED: () => "You were not here when called. Please ask reception for a new number — it goes to the end of the queue.",
    CANCELLED: () => "This turn was cancelled. Please contact reception if you still need to be seen.",
    EXPIRED: () => "This ticket is from a past day and is no longer valid. If you need to be seen, please get a new number at reception.",
  },
  staff: {
    title: "Reception screen",
    sub: "One queue, one doctor, called in ticket order, no priority.",
    callNext: "Call next number",
    issue: "Issue new ticket",
    pause: "Pause queue",
    resume: "Resume queue",
    listT: "Today’s tickets",
    cNo: "No.",
    cSt: "Status",
    cAt: "Issued",
    cAct: "Action",
    logT: "Change history",
    noneCalled: "No patient called yet",
    nextNo: (n) => `Next number: ${n}`,
    noWaiting: "No patients waiting",
    servingNote: "Press \"Finished\" when the doctor is done, then call the next patient.",
    timeLeft: "Time left for the patient to arrive",
    timeUp: "Response time is up",
    alert: (n) => `5 minutes are up. Number ${n} has not arrived — you can confirm the skip. The system never skips on its own.`,
    present: "Patient is here",
    skip: "Skip",
    skipLocked: "You can skip only after 5 minutes",
    confirm: (n) => `Confirm skipping number ${n}? It will be marked "Skipped".`,
    confirmYes: "Confirm skip",
    no: "No",
    finish: "Finished",
    cancel: "Cancel",
    reissue: "Re-register (new number)",
    reissued: (n) => `New number issued: ${n}`,
    from: (n) => `(re-registered from ${n})`,
    issued: (n) => `Issued number ${n}.`,
    printLink: "Open ticket page",
    status: {
      WAITING: "Waiting",
      CALLED: "Awaiting response",
      SERVING: "Being served",
      DONE: "Finished",
      SKIPPED: "Skipped",
      CANCELLED: "Cancelled",
    },
    errors: {
      PAUSED: "The queue is paused — no new patient can be called.",
      BUSY: "A patient is being called or seen. Finish that turn first.",
      EMPTY: "No patients waiting.",
      NOT_FOUND: "Ticket not found.",
      INVALID_STATE: "This ticket was already handled by another action. The list has been refreshed.",
      TOO_EARLY: "5 minutes are not up yet — cannot skip.",
      ALREADY_REISSUED: "This ticket was already re-registered.",
      BAD_REQUEST: "Invalid request.",
      NETWORK: "Cannot reach the server.",
      FULL: "All ticket numbers for today have been issued.",
    },
    log: {
      ISSUED: (n) => `Issued new number ${n}`,
      CALLED: (n) => `Called number ${n} — 5-minute timer started`,
      PRESENT: (n) => `Number ${n} arrived — now being served`,
      FINISHED: (n) => `Number ${n} finished`,
      SKIPPED: (n) => `Confirmed skip of number ${n} after 5 minutes absent`,
      CANCELLED: (n) => `Cancelled number ${n}`,
      REISSUED: (n, old) => `Re-registered skipped number ${old} → new number ${n} at the end`,
      PAUSED: () => "Queue paused",
      RESUMED: () => "Queue resumed",
    },
  },
};

const DICTS: Record<Lang, Dict> = { vi, en };

const LangCtx = createContext<{ lang: Lang; setLang: (l: Lang) => void; t: Dict }>({
  lang: "vi",
  setLang: () => {},
  t: vi,
});

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>("vi");
  useEffect(() => {
    try {
      const saved = localStorage.getItem("pk-lang");
      if (saved === "vi" || saved === "en") setLangState(saved);
    } catch {}
  }, []);
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  const setLang = (l: Lang) => {
    setLangState(l);
    try {
      localStorage.setItem("pk-lang", l);
    } catch {}
  };
  return <LangCtx.Provider value={{ lang, setLang, t: DICTS[lang] }}>{children}</LangCtx.Provider>;
}

export const useLang = () => useContext(LangCtx);
