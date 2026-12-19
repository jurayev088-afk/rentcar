"use client";

import ProfileHub from "@/src/features/profile/components/ProfileHub";
import { useCompanyBookings } from "@/src/hooks/use-bookings";
import { useMyCars } from "@/src/hooks/use-my-cars";

export default function ProfileOwner() {
  const carsQuery = useMyCars({ limit: 50 });
  const bookingsQuery = useCompanyBookings();

  return (
    <ProfileHub
      variant="owner"
      listingsCount={carsQuery.data?.items?.length ?? 0}
      savedCount={bookingsQuery.data?.items?.length ?? 0}
    />
  );
}
