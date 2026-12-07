import type { Metadata } from "next";
import { StaffScreen } from "@/components/StaffScreen";

export const metadata: Metadata = { title: "Màn hình lễ tân — Phòng khám An Bình", robots: "noindex" };

// LƯU Ý: chưa có đăng nhập. Phải thêm xác thực trước khi dùng ở phòng khám thật.
export default function StaffPage() {
  return <StaffScreen />;
}
