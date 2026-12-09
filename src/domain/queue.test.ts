import { describe, expect, it } from "vitest";
import {
  MAX_TICKET_NUMBER,
  canSkip,
  canTransition,
  countAhead,
  estimateWaitMinutes,
  patientView,
  pickNext,
  serviceDateOf,
  type TicketLike,
} from "./queue";

const q = (...pairs: [number, TicketLike["status"]][]): TicketLike[] =>
  pairs.map(([number, status]) => ({ number, status }));

describe("US-04/05 — số người phía trước và thời gian chờ (T = N × 5)", () => {
  it.each([
    [1, 5],
    [2, 10],
    [3, 15],
    [5, 25],
    [8, 40],
    [10, 50],
  ])("%i người phía trước → ~%i phút", (n, t) => {
    expect(estimateWaitMinutes(n)).toBe(t);
  });

  it("AC-04: không có ai phía trước → Đến lượt", () => {
    expect(patientView("WAITING", 0)).toBe("TURN");
  });

  it("đếm cả người đang được gọi và đang khám", () => {
    const tickets = q([43, "SERVING"], [44, "WAITING"], [45, "WAITING"], [46, "WAITING"]);
    expect(countAhead(tickets, 46)).toBe(3);
  });

  it("AC-05: người phía trước khám xong → giảm 1 người, 5 phút", () => {
    const before = q([43, "SERVING"], [44, "WAITING"], [45, "WAITING"]);
    const after = q([43, "DONE"], [44, "WAITING"], [45, "WAITING"]);
    expect(countAhead(after, 45)).toBe(countAhead(before, 45) - 1);
  });

  it("AC-06/07: không tính lượt bị bỏ qua hoặc đã hủy", () => {
    const tickets = q([42, "SKIPPED"], [43, "CANCELLED"], [44, "WAITING"], [45, "WAITING"]);
    expect(countAhead(tickets, 45)).toBe(1);
  });

  it("bệnh nhân đăng ký lại được tính theo số mới", () => {
    // 42 bị bỏ qua rồi đăng ký lại thành 46 (cuối hàng): phía trước là 43, 44, 45
    const tickets = q([42, "SKIPPED"], [43, "WAITING"], [44, "WAITING"], [45, "WAITING"], [46, "WAITING"]);
    expect(countAhead(tickets, 46)).toBe(3);
  });
});

describe("US-14 — gọi bệnh nhân tiếp theo", () => {
  it("AC-01: gọi số nhỏ nhất đang chờ", () => {
    expect(pickNext(q([47, "WAITING"], [45, "WAITING"], [46, "WAITING"]), false)).toEqual({
      ok: true,
      number: 45,
    });
  });
  it("không gọi khi đang có người được phục vụ", () => {
    expect(pickNext(q([44, "SERVING"], [45, "WAITING"]), false)).toEqual({ ok: false, reason: "BUSY" });
    expect(pickNext(q([44, "CALLED"], [45, "WAITING"]), false)).toEqual({ ok: false, reason: "BUSY" });
  });
  it("AC-04: không còn ai chờ", () => {
    expect(pickNext(q([44, "DONE"]), false)).toEqual({ ok: false, reason: "EMPTY" });
  });
  it("AC-05: hàng đợi tạm dừng", () => {
    expect(pickNext(q([45, "WAITING"]), true)).toEqual({ ok: false, reason: "PAUSED" });
  });
});

describe("US-15/16 — bộ đếm 5 phút và xác nhận bỏ qua", () => {
  const called = new Date("2026-12-07T08:05:00Z");
  const deadline = new Date(called.getTime() + 5 * 60_000);
  it("TC-03: 4 phút 59 giây → chưa cho bỏ qua", () => {
    expect(canSkip("CALLED", deadline, new Date(deadline.getTime() - 1000))).toBe(false);
  });
  it("TC-04/07: đúng 5 phút → cho phép bỏ qua", () => {
    expect(canSkip("CALLED", deadline, deadline)).toBe(true);
  });
  it("AC-01: chưa được gọi → không bỏ qua", () => {
    expect(canSkip("WAITING", null, deadline)).toBe(false);
  });
  it("TC-09: đã bỏ qua rồi thì không chuyển trạng thái lần nữa", () => {
    expect(canTransition("SKIPPED", "SKIPPED")).toBe(false);
  });
  it("chỉ chuyển trạng thái theo luồng hợp lệ", () => {
    expect(canTransition("WAITING", "CALLED")).toBe(true);
    expect(canTransition("WAITING", "SKIPPED")).toBe(false);
    expect(canTransition("CALLED", "SERVING")).toBe(true);
    expect(canTransition("SERVING", "DONE")).toBe(true);
  });
});

describe("mã QR của ngày cũ", () => {
  it("lượt chưa xong của ngày đã qua → Hết hạn, không hiện thời gian chờ", () => {
    expect(patientView("WAITING", 3, true)).toBe("EXPIRED");
    expect(patientView("CALLED", 0, true)).toBe("EXPIRED");
    expect(patientView("SERVING", 0, true)).toBe("EXPIRED");
  });
  it("lượt đã kết thúc của ngày cũ vẫn hiện đúng trạng thái cuối", () => {
    expect(patientView("DONE", 0, true)).toBe("DONE");
    expect(patientView("SKIPPED", 0, true)).toBe("SKIPPED");
  });
  it("lượt hôm nay không bị ảnh hưởng", () => {
    expect(patientView("WAITING", 3, false)).toBe("WAIT");
  });
});

describe("giới hạn số thứ tự", () => {
  it("dùng một giới hạn chung, đủ lớn cho một ngày", () => {
    expect(MAX_TICKET_NUMBER).toBeGreaterThanOrEqual(999);
  });
});

describe("ngày hoạt động theo múi giờ phòng khám", () => {
  it("23:30 UTC đã là ngày hôm sau ở Việt Nam", () => {
    expect(serviceDateOf(new Date("2026-12-06T23:30:00Z"), "Asia/Ho_Chi_Minh")).toBe("2026-12-07");
  });
});
