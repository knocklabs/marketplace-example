"use server";

import { auth } from "@/auth";
import { knock } from "@/lib/knock";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { z } from "zod";

const BookingFormSchema = z.object({
  tourId: z.string().min(1, "Tour ID is required"),
  dateId: z.string().min(1, "Date ID is required"),
  seats: z.coerce
    .number()
    .int()
    .positive("Number of seats must be a positive integer"),
});

export async function createNewBooking(formData: FormData) {
  // 1. Validate form data
  const validatedFields = BookingFormSchema.safeParse({
    tourId: formData.get("tourId"),
    dateId: formData.get("dateId"),
    seats: formData.get("seats"),
  });

  if (!validatedFields.success) {
    // In a real app, you'd want to redirect back with an error message.
    // For now, we'll throw an error which will be caught by error.tsx
    throw new Error(
      "Invalid booking data: " + validatedFields.error.errors[0].message
    );
  }

  const { tourId, dateId, seats } = validatedFields.data;

  // 2. Check for authentication
  const session = await auth();
  if (!session?.user?.id) {
    throw new Error("Unauthorized");
  }

  // 3. Create the booking
  const booking = await prisma.tourBooking.create({
    data: {
      tourId,
      tourDateId: dateId,
      bookedSeats: seats,
      userId: session.user.id,
    },
    include: {
      user: {
        select: {
          name: true,
          email: true,
          role: true,
        },
      },
      tour: true,
      tourDate: true,
    },
  });

  // 4. Trigger notification workflow
  await knock.workflows.trigger("tour-booked", {
    recipients: [booking.userId, booking.tour.operatorId],
    data: {
      ...booking,
    },
    cancellationKey: booking.id,
  });

  // 5. Redirect to confirmation
  redirect(`/booking-confirmation?bookingId=${booking.id}`);
}
