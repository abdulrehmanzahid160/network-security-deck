import type { Metadata } from "next";
import { PresenterView } from "@/components/engine/PresenterView";

export const metadata: Metadata = {
  title: "Presenter · Network Security & Firewalls",
};

export default function PresenterPage() {
  return <PresenterView />;
}
