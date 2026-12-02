import { Deck } from "@/components/engine/Deck";

// "/" is slide 0. The deck rewrites the address to /0?step=0 on load
// (history.replaceState), which acts as the redirect without a second page load.
export default function Home() {
  return <Deck initialSlide={0} />;
}
