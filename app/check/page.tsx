import type { Metadata } from "next";
import { CheckPage } from "@/components/engine/CheckPage";

export const metadata: Metadata = {
  title: "Check · Network Security & Firewalls",
  robots: { index: false },
};

export default function Check() {
  return <CheckPage />;
}
