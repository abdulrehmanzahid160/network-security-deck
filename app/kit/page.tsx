import type { Metadata } from "next";
import { Kit } from "@/components/visuals/Kit";

export const metadata: Metadata = {
  title: "Kit · Network Security & Firewalls",
  robots: { index: false },
};

export default function KitPage() {
  return <Kit />;
}
