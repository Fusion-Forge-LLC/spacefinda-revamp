import PropertyGrid from "@/components/home/PropertyGrid";
import { searchApartments } from "@/lib/apartments/api";
import { toPropertyCard } from "@/lib/apartments/mappers";

const GRID = {
  title: "Spaces in Ibadan",
  subtitle: "All listings are reviewed and verified by SpaceFinda before going live.",
  showListingLink: true,
};

// Fetches on its own so the rest of the home page doesn't wait on the API (it can take 30s+ to wake up)
export default async function HomeListings() {
  const { apartments } = await searchApartments({ limit: 8 });
  return <PropertyGrid {...GRID} properties={apartments.map(toPropertyCard)} />;
}

export function HomeListingsSkeleton() {
  return <PropertyGrid {...GRID} />;
}
