"use client";

import { UseWishlist } from "@/src/constants/UseWishlist";
import ProfileHub from "@/src/features/profile/components/ProfileHub";
import { useMyBookings } from "@/src/hooks/use-bookings";

export default function ProfileRenter() {
  const bookingsQuery = useMyBookings();
  const { wishlist } = UseWishlist();

  return (
    <ProfileHub
      variant="renter"
      listingsCount={bookingsQuery.data?.items?.length ?? 0}
      savedCount={wishlist.length}
    />
  );
}
