import { Deck } from "@/components/engine/Deck";
import { deck } from "@/lib/deck";

export const dynamicParams = false;

export function generateStaticParams() {
  return deck.map((_, i) => ({ slide: String(i) }));
}

export default async function SlidePage({ params }: { params: Promise<{ slide: string }> }) {
  const { slide } = await params;
  return <Deck initialSlide={Number(slide)} />;
}
